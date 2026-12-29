import { connectDB } from "../db/mongoose.js";
import { parsePagination } from "../utils/parsers.js";
import { sanitizeStudent, validateStudent, saveStudentOrSkip, processBatchStudents, fetchStudentsList, computeStudentStats, deleteStudentById, updateStudentById, batchDeleteStudents, toggleStudentStatus, getStudentFeeLedger, } from "../services/student.service.js";
/**
 * POST /api/data/upload
 * Saves a student record (or an array of students) to MongoDB.
 * Skips duplicates if GR Number or student name + father name + class matches existing record.
 */
export const uploadData = async (req, res) => {
    try {
        await connectDB();
        const body = req.body;
        if (!body || (typeof body !== "object" && !Array.isArray(body))) {
            res.status(400).json({
                success: false,
                message: "Invalid payload. Expected student data object or array.",
            });
            return;
        }
        // Single student upload (standard one-by-one from frontend)
        if (!Array.isArray(body)) {
            const studentData = sanitizeStudent(body);
            const missing = validateStudent(studentData);
            if (missing.length > 0) {
                res.status(400).json({
                    success: false,
                    message: `Missing required field(s): ${missing.join(", ")}`,
                    data: body,
                });
                return;
            }
            const result = await saveStudentOrSkip(studentData);
            const statusCode = result.action === "created" ? 201 : 200;
            res.status(statusCode).json({
                success: true,
                action: result.action,
                isDuplicate: result.isDuplicate,
                skipped: result.skipped,
                message: result.message,
                data: result.data,
            });
            return;
        }
        // Array batch mode
        const summary = await processBatchStudents(body);
        res.status(200).json({
            success: true,
            message: `Processed ${summary.total} records. ${summary.successCount} saved, ${summary.skippedCount} skipped (duplicates), ${summary.failCount} failed.`,
            summary,
        });
    }
    catch (error) {
        console.error("Error in uploadData controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error while saving student data.",
        });
    }
};
/**
 * GET /api/data/students
 * Fetch paginated list of students with search filtering
 */
export const getStudents = async (req, res) => {
    try {
        const { page, limit } = parsePagination(req.query.page, req.query.limit, 20, 100);
        const q = req.query.q ? String(req.query.q).trim() : undefined;
        const status = req.query.status ? String(req.query.status).trim() : undefined;
        const class_name = req.query.class_name ? String(req.query.class_name).trim() : undefined;
        const isTeacher = req.operator?.role === "teacher";
        // Privacy: teachers cannot filter by or view financial/welfare category fields
        const student_type = !isTeacher && req.query.student_type ? String(req.query.student_type).trim() : undefined;
        const result = await fetchStudentsList(page, limit, q, status, class_name, student_type);
        if (isTeacher && Array.isArray(result.data)) {
            const sanitizedData = result.data.map((student) => {
                const { monthly_fee, student_type: _st, fee_exempt, ...academicFields } = student;
                return academicFields;
            });
            res.status(200).json({
                success: true,
                ...result,
                data: sanitizedData,
            });
            return;
        }
        res.status(200).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error("Error in getStudents controller:", error);
        res.status(500).json({
            success: false,
            message: "Failed to retrieve student records.",
        });
    }
};
/**
 * GET /api/data/stats
 * Aggregate metrics for students
 */
export const getStudentStats = async (req, res) => {
    try {
        await connectDB();
        const stats = await computeStudentStats();
        // Privacy: strip feeExempt welfare count for teacher role
        if (req.operator?.role === "teacher") {
            const { feeExempt: _fe, ...academicStats } = stats;
            res.status(200).json({
                success: true,
                stats: academicStats,
            });
            return;
        }
        res.status(200).json({
            success: true,
            stats,
        });
    }
    catch (error) {
        console.error("Error in getStudentStats controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to retrieve student statistics.",
        });
    }
};
/**
 * DELETE /api/data/students/:id
 * Delete a student record by ID or GR Number
 */
export const deleteStudent = async (req, res) => {
    try {
        await connectDB();
        const rawId = req.params.id;
        const id = Array.isArray(rawId) ? rawId[0] : rawId;
        if (!id) {
            res.status(400).json({
                success: false,
                message: "Student ID or GR Number parameter is required.",
            });
            return;
        }
        const result = await deleteStudentById(id);
        if (!result.success) {
            res.status(result.statusCode || 404).json(result);
            return;
        }
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in deleteStudent controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to delete student record.",
        });
    }
};
/**
 * PUT /api/data/students/:id
 * Update student record
 */
export const updateStudent = async (req, res) => {
    try {
        await connectDB();
        const rawId = req.params.id;
        const id = Array.isArray(rawId) ? rawId[0] : rawId;
        if (!id) {
            res.status(400).json({
                success: false,
                message: "Student ID or GR Number parameter is required.",
            });
            return;
        }
        const updates = req.body;
        const result = await updateStudentById(id, updates);
        if (!result.success) {
            res.status(result.statusCode || 404).json(result);
            return;
        }
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in updateStudent controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to update student record.",
        });
    }
};
/**
 * POST /api/data/students/batch-delete
 * Bulk delete student records
 */
export const batchDeleteStudentsHandler = async (req, res) => {
    try {
        await connectDB();
        const { ids } = req.body || {};
        if (!Array.isArray(ids) || ids.length === 0) {
            res.status(400).json({
                success: false,
                message: "Array of student IDs or GR Numbers is required.",
            });
            return;
        }
        const result = await batchDeleteStudents(ids);
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in batchDeleteStudentsHandler:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to execute batch deletion of students.",
        });
    }
};
/**
 * PATCH /api/data/students/:id/status
 * Toggle student lifecycle status (Rule 7: Active vs. Left)
 */
export const toggleStudentStatusHandler = async (req, res) => {
    try {
        await connectDB();
        const rawId = req.params.id;
        const id = Array.isArray(rawId) ? rawId[0] : rawId;
        const { status } = req.body || {};
        if (!id) {
            res.status(400).json({
                success: false,
                message: "Student ID or GR Number parameter is required.",
            });
            return;
        }
        if (!status || !["active", "left"].includes(String(status).toLowerCase())) {
            res.status(400).json({
                success: false,
                message: 'Status must be either "Active" or "Left".',
            });
            return;
        }
        const targetStatus = String(status).toLowerCase() === "left" ? "Left" : "Active";
        const result = await toggleStudentStatus(id, targetStatus);
        if (!result.success) {
            res.status(404).json(result);
            return;
        }
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in toggleStudentStatusHandler:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to toggle student status.",
        });
    }
};
/**
 * GET /api/data/students/:id/ledger
 * Individual Student Fee Ledger (Section 5 View 3)
 */
export const getStudentLedgerHandler = async (req, res) => {
    try {
        await connectDB();
        const rawId = req.params.id;
        const id = Array.isArray(rawId) ? rawId[0] : rawId;
        if (!id) {
            res.status(400).json({
                success: false,
                message: "Student ID or GR Number parameter is required.",
            });
            return;
        }
        // Defense-in-depth: only Admin, Cashier, and bound Student may view financial fee ledgers
        const role = req.operator?.role;
        if (role !== "admin" && role !== "cashier" && role !== "student") {
            res.status(403).json({
                success: false,
                message: "Forbidden: your role is not permitted to view student fee ledgers.",
            });
            return;
        }
        // Defense-in-depth: student role can only retrieve their own bound GR number
        if (req.operator?.role === "student") {
            const boundGr = (req.operator.gr_number || "").trim();
            if (!boundGr) {
                res.status(403).json({
                    success: false,
                    message: "Your student account is not yet linked to a GR Number. Please contact the school administrator.",
                });
                return;
            }
            if (id.trim().toLowerCase() !== boundGr.toLowerCase()) {
                res.status(403).json({
                    success: false,
                    message: "Forbidden: students may only access their own fee ledger.",
                });
                return;
            }
            const result = await getStudentFeeLedger(boundGr);
            if (!result.success) {
                res.status(404).json(result);
                return;
            }
            res.status(200).json(result);
            return;
        }
        const result = await getStudentFeeLedger(id);
        if (!result.success) {
            res.status(404).json(result);
            return;
        }
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in getStudentLedgerHandler:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to retrieve student fee ledger.",
        });
    }
};
//# sourceMappingURL=data.controller.js.map