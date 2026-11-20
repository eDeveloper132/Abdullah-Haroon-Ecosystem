import { Student } from "../models/student.model.js";
import { connectDB } from "../db/mongoose.js";
// Helper to escape regex special characters
const escapeRegex = (str) => {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};
// Helper to parse boolean values commonly found in Excel (yes/no, true/false, 1/0)
const parseBoolean = (value) => {
    if (typeof value === "boolean")
        return value;
    if (typeof value === "number")
        return value === 1;
    if (typeof value === "string") {
        const normalized = value.trim().toLowerCase();
        return ["yes", "true", "1", "exempt", "free", "y"].includes(normalized);
    }
    return false;
};
// Helper to parse dates safely from string, number, or Date
const parseDate = (value) => {
    if (!value)
        return null;
    if (value instanceof Date && !isNaN(value.getTime()))
        return value;
    if (typeof value === "number") {
        // Excel serial date conversion: days since Dec 30, 1899
        const utcDays = Math.floor(value - 25569);
        const utcValue = utcDays * 86400;
        const dateInfo = new Date(utcValue * 1000);
        return isNaN(dateInfo.getTime()) ? null : dateInfo;
    }
    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed)
            return null;
        const parsed = new Date(trimmed);
        return isNaN(parsed.getTime()) ? null : parsed;
    }
    return null;
};
// Sanitize and normalize a student payload
const sanitizeStudent = (payload) => {
    const gr_number = payload.gr_number !== undefined && payload.gr_number !== null
        ? String(payload.gr_number).trim()
        : "";
    const student_name = payload.student_name ? String(payload.student_name).trim() : "";
    const father_name = payload.father_name ? String(payload.father_name).trim() : "";
    const class_name = payload.class_name ? String(payload.class_name).trim() : "";
    const section = payload.section ? String(payload.section).trim() : "A";
    const student_type = payload.student_type ? String(payload.student_type).trim() : "regular";
    const status = payload.status ? String(payload.status).trim() : "active";
    const fee_exempt = parseBoolean(payload.fee_exempt);
    const admission_date = parseDate(payload.admission_date);
    return {
        gr_number,
        student_name,
        father_name,
        class_name,
        section: section || "A",
        student_type: student_type || "regular",
        fee_exempt,
        status: status || "active",
        admission_date,
    };
};
/**
 * POST /api/data/upload
 * Saves a student record (or an array of students) to MongoDB.
 * Checks for duplicate data: if record already exists (by gr_number or exact student+father+class),
 * skips saving that record and allows caller to move on to the next item.
 */
export const uploadData = async (req, res) => {
    try {
        await connectDB();
        const body = req.body;
        if (!body || (typeof body !== "object" && !Array.isArray(body))) {
            res.status(400).json({
                success: false,
                message: "Invalid payload. Expected student data object.",
            });
            return;
        }
        // Handle single student upload (standard one-by-one from frontend)
        if (!Array.isArray(body)) {
            const studentData = sanitizeStudent(body);
            // Validation
            const missingFields = [];
            if (!studentData.gr_number)
                missingFields.push("gr_number");
            if (!studentData.student_name)
                missingFields.push("student_name");
            if (!studentData.father_name)
                missingFields.push("father_name");
            if (!studentData.class_name)
                missingFields.push("class_name");
            if (missingFields.length > 0) {
                res.status(400).json({
                    success: false,
                    message: `Missing required field(s): ${missingFields.join(", ")}`,
                    data: body,
                });
                return;
            }
            // Check if student already exists in database (by GR Number OR exact student_name + father_name + class_name)
            const existing = await Student.findOne({
                $or: [
                    { gr_number: studentData.gr_number },
                    {
                        student_name: { $regex: new RegExp(`^${escapeRegex(studentData.student_name)}$`, "i") },
                        father_name: { $regex: new RegExp(`^${escapeRegex(studentData.father_name)}$`, "i") },
                        class_name: { $regex: new RegExp(`^${escapeRegex(studentData.class_name)}$`, "i") },
                    },
                ],
            });
            // If duplicate found, DO NOT overwrite or fail; SKIP it and return skipped status
            if (existing) {
                const isSameGr = existing.gr_number === studentData.gr_number;
                const duplicateReason = isSameGr
                    ? `GR #${studentData.gr_number} (${existing.student_name}) pehle se database mein mojood hai`
                    : `Student "${studentData.student_name}" s/o "${studentData.father_name}" in class "${studentData.class_name}" (GR #${existing.gr_number}) pehle se mojood hai`;
                res.status(200).json({
                    success: true,
                    action: "skipped",
                    isDuplicate: true,
                    skipped: true,
                    message: `Duplicate record: ${duplicateReason}. Is record ko chhorr kar agla pick kar liya gaya.`,
                    data: existing,
                });
                return;
            }
            // If not duplicate, create new student record
            try {
                const newStudent = new Student(studentData);
                const savedStudent = await newStudent.save();
                res.status(201).json({
                    success: true,
                    action: "created",
                    isDuplicate: false,
                    skipped: false,
                    message: `Student GR #${studentData.gr_number} (${studentData.student_name}) successfully save ho gaya.`,
                    data: savedStudent,
                });
                return;
            }
            catch (insertErr) {
                // Catch duplicate key error (E11000) just in case of parallel requests
                if (insertErr.code === 11000) {
                    res.status(200).json({
                        success: true,
                        action: "skipped",
                        isDuplicate: true,
                        skipped: true,
                        message: `Duplicate GR #${studentData.gr_number} pehle se database mein mojood hai. Skip kar diya gaya.`,
                    });
                    return;
                }
                throw insertErr;
            }
        }
        // If an array was sent (batch mode)
        const results = {
            total: body.length,
            successCount: 0,
            skippedCount: 0,
            failCount: 0,
            skipped: [],
            errors: [],
        };
        for (const item of body) {
            try {
                const studentData = sanitizeStudent(item);
                if (!studentData.gr_number || !studentData.student_name) {
                    results.failCount++;
                    results.errors.push({
                        gr_number: studentData.gr_number || "N/A",
                        error: "gr_number and student_name are required",
                    });
                    continue;
                }
                // Duplicate check
                const existing = await Student.findOne({
                    $or: [
                        { gr_number: studentData.gr_number },
                        {
                            student_name: { $regex: new RegExp(`^${escapeRegex(studentData.student_name)}$`, "i") },
                            father_name: { $regex: new RegExp(`^${escapeRegex(studentData.father_name)}$`, "i") },
                            class_name: { $regex: new RegExp(`^${escapeRegex(studentData.class_name)}$`, "i") },
                        },
                    ],
                });
                if (existing) {
                    results.skippedCount++;
                    results.skipped.push({
                        gr_number: studentData.gr_number,
                        student_name: studentData.student_name,
                        reason: `Duplicate with GR #${existing.gr_number}`,
                    });
                    continue; // Skip this duplicate record and proceed to next!
                }
                const newStudent = new Student(studentData);
                await newStudent.save();
                results.successCount++;
            }
            catch (err) {
                if (err.code === 11000) {
                    results.skippedCount++;
                    results.skipped.push({
                        gr_number: item?.gr_number || "N/A",
                        reason: "Duplicate GR Number (unique constraint)",
                    });
                    continue;
                }
                results.failCount++;
                results.errors.push({
                    gr_number: item?.gr_number || "N/A",
                    error: err.message || "Failed to save student",
                });
            }
        }
        res.status(200).json({
            success: true,
            message: `Processed ${results.total} records. ${results.successCount} saved, ${results.skippedCount} skipped (duplicates), ${results.failCount} failed.`,
            summary: results,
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
 * Fetches saved students with optional search, class filter, and pagination.
 */
export const getStudents = async (req, res) => {
    try {
        await connectDB();
        const { q, class_name, section, status, page = "1", limit = "50" } = req.query;
        const query = {};
        if (q) {
            const searchRegex = new RegExp(String(q).trim(), "i");
            query.$or = [
                { gr_number: searchRegex },
                { student_name: searchRegex },
                { father_name: searchRegex },
            ];
        }
        if (class_name) {
            query.class_name = String(class_name).trim();
        }
        if (section) {
            query.section = String(section).trim();
        }
        if (status) {
            query.status = String(status).trim();
        }
        const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
        const limitNum = Math.min(200, Math.max(1, parseInt(String(limit), 10) || 50));
        const skip = (pageNum - 1) * limitNum;
        const [students, total] = await Promise.all([
            Student.find(query).sort({ updatedAt: -1 }).skip(skip).limit(limitNum),
            Student.countDocuments(query),
        ]);
        res.status(200).json({
            success: true,
            total,
            page: pageNum,
            totalPages: Math.ceil(total / limitNum),
            count: students.length,
            data: students,
        });
    }
    catch (error) {
        console.error("Error in getStudents controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error while fetching students.",
        });
    }
};
/**
 * GET /api/data/stats
 * Quick summary of student statistics.
 */
export const getStudentStats = async (req, res) => {
    try {
        await connectDB();
        const [total, active, feeExempt, classes] = await Promise.all([
            Student.countDocuments(),
            Student.countDocuments({ status: "active" }),
            Student.countDocuments({ fee_exempt: true }),
            Student.distinct("class_name"),
        ]);
        res.status(200).json({
            success: true,
            stats: {
                total,
                active,
                feeExempt,
                totalClasses: classes.length,
                classes,
            },
        });
    }
    catch (error) {
        console.error("Error in getStudentStats controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error while fetching student stats.",
        });
    }
};
//# sourceMappingURL=data.controller.js.map