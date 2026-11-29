import { Student } from "../models/student.model.js";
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
    const section = payload.section ? String(payload.section).trim() : "A";
    // Enforce Orphanage rule: If student_type is Orphanage, fee_exempt is strictly true
    const rawType = payload.student_type ? String(payload.student_type).trim() : "Regular";
    const isOrphanage = rawType.toLowerCase() === "orphanage";
    const student_type = isOrphanage ? "Orphanage" : (rawType.charAt(0).toUpperCase() + rawType.slice(1).toLowerCase());
    const rawStatus = payload.status ? String(payload.status).trim().toLowerCase() : "active";
    const status = rawStatus || "active";
    const fee_exempt = isOrphanage ? true : parseBoolean(payload.fee_exempt);
    const admission_date = parseDate(payload.admission_date);
    return {
        gr_number,
        student_name,
        father_name,
        class_name,
        section: section || "A",
        student_type,
        fee_exempt,
        status: status || "active",
        admission_date,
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
    return results;
};
/**
 * Fetch students list with pagination and search
 */
export const fetchStudentsList = async (page = 1, limit = 20, q) => {
    const query = {};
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
    const [total, active, feeExempt, classBreakdown] = await Promise.all([
        Student.countDocuments(),
        Student.countDocuments({ status: { $regex: /^active$/i } }),
        Student.countDocuments({ fee_exempt: true }),
        Student.aggregate([
            { $group: { _id: "$class_name", count: { $sum: 1 } } },
            { $sort: { _id: 1 } },
        ]),
    ]);
    return {
        total,
        active,
        feeExempt,
        inactive: total - active,
        classBreakdown,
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
    }
    else if (updates.fee_exempt !== undefined) {
        updates.fee_exempt = parseBoolean(updates.fee_exempt);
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
    return {
        success: true,
        deletedCount: result.deletedCount || 0,
        message: `Successfully deleted ${result.deletedCount || 0} student record(s).`,
    };
};
//# sourceMappingURL=student.service.js.map