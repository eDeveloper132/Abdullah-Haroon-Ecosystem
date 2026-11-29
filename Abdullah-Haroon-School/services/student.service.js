import { Student } from "../models/student.model.js";
import { FeeVoucher } from "../models/voucher.model.js";
import { FeePayment } from "../models/payment.model.js";
import { recordAuditEvent } from "./audit.service.js";
import { escapeRegex, parseBoolean, parseDate } from "../utils/parsers.js";
/**
 * Sanitize and normalize raw student payload from request
 */
export const sanitizeStudent = (payload) => {
    const gr_number = payload.gr_number !== undefined && payload.gr_number !== null
        ? String(payload.gr_number).trim()
        : "";
    const student_name = payload.student_name ? String(payload.student_name).trim() : "";
    const father_name = payload.father_name ? String(payload.father_name).trim() : "";
    const class_name = payload.class_name ? String(payload.class_name).trim() : "";
    const section = payload.section ? String(payload.section).trim() : "";
    // Enforce Orphanage rule: If student_type is Orphanage, fee_exempt is strictly true, monthly_fee is permanently 0
    const rawType = payload.student_type ? String(payload.student_type).trim() : "Regular";
    const isOrphanage = rawType.toLowerCase() === "orphanage";
    const student_type = isOrphanage ? "Orphanage" : (rawType.charAt(0).toUpperCase() + rawType.slice(1).toLowerCase());
    const rawStatus = payload.status ? String(payload.status).trim().toLowerCase() : "active";
    const status = rawStatus === "left" ? "Left" : "Active";
    const fee_exempt = isOrphanage ? true : parseBoolean(payload.fee_exempt);
    // Individual agreed monthly fee (PKR 0 for Orphanage)
    const monthly_fee = isOrphanage
        ? 0
        : payload.monthly_fee !== undefined && payload.monthly_fee !== null && payload.monthly_fee !== ""
            ? Math.max(0, Number(payload.monthly_fee))
            : payload.fee !== undefined && payload.fee !== null && payload.fee !== ""
                ? Math.max(0, Number(payload.fee))
                : 0;
    const admission_date = parseDate(payload.admission_date);
    const left_date = status === "Left" ? (parseDate(payload.left_date) || new Date()) : null;
    return {
        gr_number,
        student_name,
        father_name,
        class_name,
        section,
        student_type,
        monthly_fee,
        fee_exempt,
        status,
        admission_date,
        left_date,
    };
};
/**
 * Validate required fields
 */
export const validateStudent = (data) => {
    const missing = [];
    if (!data.gr_number)
        missing.push("gr_number");
    if (!data.student_name)
        missing.push("student_name");
    if (!data.father_name)
        missing.push("father_name");
    if (!data.class_name)
        missing.push("class_name");
    return missing;
};
/**
 * Check duplicate and save student or skip
 */
export const saveStudentOrSkip = async (studentData) => {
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
    if (existing) {
        const isSameGr = existing.gr_number === studentData.gr_number;
        const reason = isSameGr
            ? `GR #${studentData.gr_number} (${existing.student_name}) pehle se database mein mojood hai`
            : `Student "${studentData.student_name}" s/o "${studentData.father_name}" in class "${studentData.class_name}" (GR #${existing.gr_number}) pehle se mojood hai`;
        return {
            action: "skipped",
            isDuplicate: true,
            skipped: true,
            message: `Duplicate record: ${reason}. Is record ko chhorr kar agla pick kar liya gaya.`,
            data: existing,
        };
    }
    try {
        const newStudent = new Student(studentData);
        const saved = await newStudent.save();
        // Record audit event for admission
        recordAuditEvent({
            action: "STUDENT_ADMISSION",
            action_category: "Student_Lifecycle",
            entity_type: "Student",
            entity_id: saved.gr_number,
            student_gr: saved.gr_number,
            student_name: saved.student_name,
            class_name: saved.class_name,
            amount: saved.monthly_fee || 0,
            operator_name: "Miss Hina",
            operator_id: "USR-102",
            description: `New student admitted: ${saved.student_name} (GR #${saved.gr_number}) into ${saved.class_name} with monthly fee PKR ${saved.monthly_fee}.`,
            severity: "Success",
            details: { gr_number: saved.gr_number, class_name: saved.class_name, student_type: saved.student_type },
        }).catch(() => { });
        return {
            action: "created",
            isDuplicate: false,
            skipped: false,
            message: `Student GR #${studentData.gr_number} (${studentData.student_name}) successfully save ho gaya.`,
            data: saved,
        };
    }
    catch (err) {
        if (err.code === 11000) {
            return {
                action: "skipped",
                isDuplicate: true,
                skipped: true,
                message: `Duplicate GR #${studentData.gr_number} pehle se database mein mojood hai. Skip kar diya gaya.`,
                data: null,
            };
        }
        throw err;
    }
};
/**
 * Batch process array of students
 */
export const processBatchStudents = async (items) => {
    const results = {
        total: items.length,
        successCount: 0,
        skippedCount: 0,
        failCount: 0,
        skipped: [],
        errors: [],
    };
    for (const item of items) {
        try {
            const studentData = sanitizeStudent(item);
            const missing = validateStudent(studentData);
            if (missing.length > 0) {
                results.failCount++;
                results.errors.push({
                    gr_number: studentData.gr_number || "N/A",
                    error: `Missing required: ${missing.join(", ")}`,
                });
                continue;
            }
            const res = await saveStudentOrSkip(studentData);
            if (res.action === "skipped") {
                results.skippedCount++;
                results.skipped.push({
                    gr_number: studentData.gr_number,
                    student_name: studentData.student_name,
                    reason: res.message,
                });
            }
            else {
                results.successCount++;
            }
        }
        catch (err) {
            results.failCount++;
            results.errors.push({
                gr_number: item?.gr_number || "N/A",
                error: err.message || "Failed to save student",
            });
        }
    }
    // Audit log for bulk student import
    if (results.successCount > 0) {
        recordAuditEvent({
            action: "STUDENT_BATCH_IMPORT",
            action_category: "Student_Lifecycle",
            entity_type: "Student",
            entity_id: `BATCH-STD-${Date.now()}`,
            operator_name: "Miss Hina",
            operator_id: "USR-102",
            description: `Excel batch import: ${results.successCount} student(s) imported, ${results.skippedCount} skipped, ${results.failCount} failed.`,
            severity: "Success",
            details: {
                total: results.total,
                successCount: results.successCount,
                skippedCount: results.skippedCount,
                failCount: results.failCount,
            },
        }).catch(() => { });
    }
    return results;
};
/**
 * Fetch students list with pagination, search, status filter, and class filter
 */
export const fetchStudentsList = async (page = 1, limit = 20, q, statusFilter, classNameFilter, studentTypeFilter) => {
    const query = {};
    // Status lifecycle filter (Active vs. Left repository)
    if (statusFilter && statusFilter.toLowerCase() === "left") {
        query.status = { $regex: /^left$/i };
    }
    else if (statusFilter && statusFilter.toLowerCase() === "active") {
        query.status = { $regex: /^active$/i };
    }
    else if (statusFilter && statusFilter.toLowerCase() === "all") {
        // Show all without status filtering
    }
    else if (!q) {
        // By default, display Active students as per Rule 7
        query.status = { $regex: /^active$/i };
    }
    if (classNameFilter && classNameFilter.trim()) {
        query.class_name = { $regex: new RegExp(`^${escapeRegex(classNameFilter.trim())}$`, "i") };
    }
    if (studentTypeFilter && studentTypeFilter.trim()) {
        query.student_type = { $regex: new RegExp(`^${escapeRegex(studentTypeFilter.trim())}$`, "i") };
    }
    if (q && q.trim()) {
        const safeQ = escapeRegex(q.trim());
        query.$or = [
            { gr_number: { $regex: safeQ, $options: "i" } },
            { student_name: { $regex: safeQ, $options: "i" } },
            { father_name: { $regex: safeQ, $options: "i" } },
            { class_name: { $regex: safeQ, $options: "i" } },
        ];
    }
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
        Student.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Student.countDocuments(query),
    ]);
    return {
        data,
        total,
        page,
        totalPages: Math.ceil(total / limit) || 1,
        count: data.length,
    };
};
/**
 * Compute aggregate student statistics
 */
export const computeStudentStats = async () => {
    const [total, active, feeExempt, leftCount, classBreakdown] = await Promise.all([
        Student.countDocuments(),
        Student.countDocuments({ status: { $regex: /^active$/i } }),
        Student.countDocuments({ fee_exempt: true }),
        Student.countDocuments({ status: { $regex: /^left$/i } }),
        Student.aggregate([
            { $group: { _id: "$class_name", count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
        ]),
    ]);
    return {
        total,
        active,
        feeExempt,
        left: leftCount,
        inactive: total - active,
        classBreakdown,
    };
};
/**
 * Toggle student lifecycle status (Rule 7: Active vs. Left)
 * Preserves all past fee history, payment records, and vouchers intact.
 */
export const toggleStudentStatus = async (idOrGr, targetStatus) => {
    let filter = { gr_number: idOrGr.trim() };
    if (idOrGr.match(/^[0-9a-fA-F]{24}$/)) {
        filter = { _id: idOrGr };
    }
    const isLeft = targetStatus.toLowerCase() === "left";
    const updates = {
        status: isLeft ? "Left" : "Active",
        left_date: isLeft ? new Date() : null,
    };
    const updated = await Student.findOneAndUpdate(filter, { $set: updates }, { new: true });
    if (!updated) {
        return {
            success: false,
            message: `Student with identifier "${idOrGr}" not found.`,
            data: null,
        };
    }
    // Audit Log lifecycle transition (Active vs Left)
    try {
        await recordAuditEvent({
            action: isLeft ? "STUDENT_LEFT" : "STUDENT_REACTIVATED",
            action_category: "Student_Lifecycle",
            entity_type: "Student",
            entity_id: updated.gr_number,
            student_gr: updated.gr_number,
            student_name: updated.student_name,
            class_name: updated.class_name,
            operator_name: "Miss Hina",
            operator_id: "USR-102",
            description: isLeft
                ? `Student ${updated.student_name} (GR #${updated.gr_number}) status transitioned to Left.`
                : `Student ${updated.student_name} (GR #${updated.gr_number}) reactivated to Active.`,
            severity: isLeft ? "Warning" : "Success",
            details: { previousStatus: isLeft ? "Active" : "Left", newStatus: updated.status, left_date: updated.left_date },
        });
    }
    catch (err) {
        console.error("Failed to record student lifecycle audit log:", err);
    }
    return {
        success: true,
        message: isLeft
            ? `Student ${updated.student_name} (GR #${updated.gr_number}) has been marked as Left. Historical records and vouchers are preserved.`
            : `Student ${updated.student_name} (GR #${updated.gr_number}) has been successfully reactivated to Active status.`,
        data: updated,
    };
};
/**
 * Individual Student Fee Ledger (Section 5 View 3)
 * Comprehensive profile ledger displaying full payment history, voucher breakdown,
 * total paid to date, and current balance due.
 */
export const getStudentFeeLedger = async (idOrGr) => {
    let student = null;
    if (idOrGr.match(/^[0-9a-fA-F]{24}$/)) {
        student = await Student.findById(idOrGr).lean();
    }
    if (!student) {
        student = await Student.findOne({ gr_number: idOrGr.trim() }).lean();
    }
    if (!student) {
        return {
            success: false,
            message: `Student with identifier "${idOrGr}" not found.`,
            data: null,
        };
    }
    const [vouchers, payments] = await Promise.all([
        FeeVoucher.find({ gr_number: student.gr_number }).sort({ billing_month: 1, createdAt: 1 }).lean(),
        FeePayment.find({ gr_number: student.gr_number }).sort({ createdAt: 1 }).lean(),
    ]);
    let totalBilled = 0;
    let totalPaid = 0;
    for (const v of vouchers) {
        const fee = v.monthly_fee || v.base_fee || 0;
        const arrears = v.previous_arrears || v.arrears_amount || 0;
        const payable = v.total_payable || v.total_payable_before_due || (fee + arrears);
        const paid = v.amount_paid !== undefined ? v.amount_paid : (v.payment_status === "Paid" ? payable : 0);
        totalBilled += fee;
        totalPaid += paid;
    }
    const currentBalanceDue = Math.max(0, totalBilled - totalPaid);
    return {
        success: true,
        data: {
            student,
            vouchers,
            payments,
            summary: {
                totalVouchers: vouchers.length,
                totalPayments: payments.length,
                totalBilled,
                totalPaid,
                currentBalanceDue,
                monthly_fee: student.monthly_fee || 0,
                status: student.status,
            },
        },
    };
};
/**
 * Delete a student record by MongoDB ID or GR Number
 */
export const deleteStudentById = async (idOrGr) => {
    let deleted = null;
    if (idOrGr.match(/^[0-9a-fA-F]{24}$/)) {
        deleted = await Student.findByIdAndDelete(idOrGr);
    }
    if (!deleted) {
        deleted = await Student.findOneAndDelete({ gr_number: idOrGr.trim() });
    }
    if (!deleted) {
        return {
            success: false,
            message: `Student with identifier "${idOrGr}" not found.`,
            data: null,
        };
    }
    try {
        await recordAuditEvent({
            action: "STUDENT_DELETED",
            action_category: "Administrative",
            entity_type: "Student",
            entity_id: deleted.gr_number,
            student_gr: deleted.gr_number,
            student_name: deleted.student_name,
            class_name: deleted.class_name,
            operator_name: "Miss Hina",
            operator_id: "USR-102",
            description: `Student ${deleted.student_name} (GR #${deleted.gr_number}) permanently deleted from records.`,
            severity: "Critical",
            details: { deletedRecord: deleted },
        });
    }
    catch (err) {
        console.error("Failed to record student deletion audit log:", err);
    }
    return {
        success: true,
        message: `Student ${deleted.student_name} (GR #${deleted.gr_number}) successfully deleted.`,
        data: deleted,
    };
};
/**
 * Update a student record by ID or GR Number
 */
export const updateStudentById = async (idOrGr, updates) => {
    let filter = { gr_number: idOrGr.trim() };
    if (idOrGr.match(/^[0-9a-fA-F]{24}$/)) {
        filter = { _id: idOrGr };
    }
    // Handle Orphanage student rule if student_type changed
    if (updates.student_type && String(updates.student_type).toLowerCase() === "orphanage") {
        updates.student_type = "Orphanage";
        updates.fee_exempt = true;
        updates.monthly_fee = 0;
    }
    else if (updates.fee_exempt !== undefined) {
        updates.fee_exempt = parseBoolean(updates.fee_exempt);
    }
    if (updates.monthly_fee !== undefined && updates.monthly_fee !== null) {
        updates.monthly_fee = Math.max(0, Number(updates.monthly_fee));
    }
    if (updates.status) {
        const s = String(updates.status).trim().toLowerCase();
        updates.status = s === "left" ? "Left" : "Active";
        if (updates.status === "Left" && !updates.left_date) {
            updates.left_date = new Date();
        }
        else if (updates.status === "Active") {
            updates.left_date = null;
        }
    }
    if (updates.admission_date) {
        updates.admission_date = parseDate(updates.admission_date);
    }
    const updated = await Student.findOneAndUpdate(filter, { $set: updates }, { new: true, runValidators: true });
    if (!updated) {
        return {
            success: false,
            message: `Student with identifier "${idOrGr}" not found.`,
            data: null,
        };
    }
    try {
        await recordAuditEvent({
            action: "STUDENT_UPDATED",
            action_category: "Administrative",
            entity_type: "Student",
            entity_id: updated.gr_number,
            student_gr: updated.gr_number,
            student_name: updated.student_name,
            class_name: updated.class_name,
            operator_name: "Miss Hina",
            operator_id: "USR-102",
            description: `Student ${updated.student_name} (GR #${updated.gr_number}) profile updated.`,
            severity: "Info",
            details: updates,
        });
    }
    catch (err) {
        console.error("Failed to record student update audit log:", err);
    }
    return {
        success: true,
        message: `Student ${updated.student_name} (GR #${updated.gr_number}) successfully updated.`,
        data: updated,
    };
};
/**
 * Bulk delete students by array of IDs or GR Numbers
 */
export const batchDeleteStudents = async (idsOrGrs) => {
    if (!Array.isArray(idsOrGrs) || idsOrGrs.length === 0) {
        return {
            success: false,
            deletedCount: 0,
            message: "No student IDs provided for batch deletion.",
        };
    }
    const objectIds = idsOrGrs.filter((id) => id.match(/^[0-9a-fA-F]{24}$/));
    const grNumbers = idsOrGrs.map((id) => id.trim());
    const result = await Student.deleteMany({
        $or: [
            { _id: { $in: objectIds } },
            { gr_number: { $in: grNumbers } },
        ],
    });
    if (result.deletedCount && result.deletedCount > 0) {
        recordAuditEvent({
            action: "STUDENT_BATCH_DELETED",
            action_category: "Administrative",
            entity_type: "Student",
            entity_id: `BATCH-DEL-${Date.now()}`,
            operator_name: "Miss Hina",
            operator_id: "USR-102",
            description: `Bulk deletion: ${result.deletedCount} student record(s) permanently removed.`,
            severity: "Critical",
            details: { requestedCount: idsOrGrs.length, deletedCount: result.deletedCount },
        }).catch(() => { });
    }
    return {
        success: true,
        deletedCount: result.deletedCount || 0,
        message: `Successfully deleted ${result.deletedCount || 0} student record(s).`,
    };
};
//# sourceMappingURL=student.service.js.map