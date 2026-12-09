import { Teacher } from "../models/teacher.model.js";
import { Salary } from "../models/salary.model.js";
import { findTrueMaxSuffix, getNextSequence } from "../models/counter.model.js";
import { recordAuditEvent } from "./audit.service.js";
import { escapeRegex, parseNumber, parsePagination } from "../utils/parsers.js";
/**
 * Generate sequential teacher ID e.g. TCH-001, TCH-002...
 */
export const getNextTeacherId = async () => {
    const existingMax = await findTrueMaxSuffix(Teacher, "teacher_id", /^TCH-\d+$/);
    const nextSeq = await getNextSequence("TCH", existingMax);
    return `TCH-${String(nextSeq).padStart(3, "0")}`;
};
/**
 * Batch create or update teachers from Excel / bulk payload
 */
export const batchCreateTeachers = async (items, operator = "Miss Hina") => {
    if (!Array.isArray(items) || items.length === 0) {
        return {
            success: false,
            message: "No teacher records provided for batch upload.",
            count: 0,
        };
    }
    // Find base sequential ID
    let currentSeq = 1;
    const latest = await Teacher.findOne({ teacher_id: /^TCH-\d+$/ })
        .sort({ teacher_id: -1 })
        .lean();
    if (latest) {
        const match = latest.teacher_id.match(/^TCH-(\d+)$/);
        if (match && match[1]) {
            currentSeq = parseInt(match[1], 10) + 1;
        }
    }
    let createdCount = 0;
    let updatedCount = 0;
    let errorCount = 0;
    const errors = [];
    const processedRecords = [];
    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (!item.name || !item.name.trim()) {
            errorCount++;
            errors.push({ row: i + 1, name: "Unknown", error: "Teacher name is required." });
            continue;
        }
        try {
            let teacher_id = item.teacher_id?.trim();
            if (!teacher_id) {
                teacher_id = `TCH-${String(currentSeq++).padStart(3, "0")}`;
            }
            else {
                const match = teacher_id.match(/^TCH-(\d+)$/);
                if (match && match[1]) {
                    const num = parseInt(match[1], 10);
                    if (num >= currentSeq) {
                        currentSeq = num + 1;
                    }
                }
            }
            let assigned_classes = [];
            if (Array.isArray(item.assigned_classes)) {
                assigned_classes = item.assigned_classes;
            }
            else if (typeof item.assigned_classes === "string" && item.assigned_classes.trim()) {
                assigned_classes = item.assigned_classes.split(",").map((c) => c.trim()).filter(Boolean);
            }
            const existingTeacher = await Teacher.findOne({ teacher_id });
            if (existingTeacher) {
                existingTeacher.name = item.name.trim();
                if (item.father_or_husband_name)
                    existingTeacher.father_or_husband_name = item.father_or_husband_name.trim();
                if (item.cnic)
                    existingTeacher.cnic = item.cnic.trim();
                if (item.phone)
                    existingTeacher.phone = item.phone.trim();
                if (item.email)
                    existingTeacher.email = item.email.trim();
                if (item.qualification)
                    existingTeacher.qualification = item.qualification.trim();
                if (item.designation)
                    existingTeacher.designation = item.designation.trim();
                if (item.subject_specialization)
                    existingTeacher.subject_specialization = item.subject_specialization.trim();
                if (assigned_classes.length > 0)
                    existingTeacher.assigned_classes = assigned_classes;
                if (item.monthly_base_salary !== undefined) {
                    existingTeacher.monthly_base_salary = Math.max(0, parseNumber(item.monthly_base_salary, existingTeacher.monthly_base_salary));
                }
                if (item.status) {
                    existingTeacher.status = item.status === "Left" ? "Left" : "Active";
                    if (item.status === "Left")
                        existingTeacher.left_date = new Date();
                }
                if (item.address)
                    existingTeacher.address = item.address.trim();
                if (item.bank_account_info)
                    existingTeacher.bank_account_info = item.bank_account_info.trim();
                if (item.notes)
                    existingTeacher.notes = item.notes;
                const updated = await existingTeacher.save();
                updatedCount++;
                processedRecords.push(updated);
            }
            else {
                const newTeacher = new Teacher({
                    teacher_id,
                    name: item.name.trim(),
                    father_or_husband_name: item.father_or_husband_name?.trim() || "",
                    cnic: item.cnic?.trim() || "",
                    phone: item.phone?.trim() || "",
                    email: item.email?.trim() || "",
                    qualification: item.qualification?.trim() || "",
                    designation: item.designation?.trim() || "Teacher",
                    subject_specialization: item.subject_specialization?.trim() || "",
                    assigned_classes,
                    joining_date: item.joining_date ? new Date(item.joining_date) : new Date(),
                    monthly_base_salary: Math.max(0, parseNumber(item.monthly_base_salary, 0)),
                    status: item.status === "Left" ? "Left" : "Active",
                    left_date: item.status === "Left" ? new Date() : null,
                    address: item.address?.trim() || "",
                    bank_account_info: item.bank_account_info?.trim() || "Cash",
                    notes: item.notes || "",
                });
                const saved = await newTeacher.save();
                createdCount++;
                processedRecords.push(saved);
            }
        }
        catch (err) {
            errorCount++;
            errors.push({ row: i + 1, name: item.name, error: err.message || "Failed to process record" });
        }
    }
    // Audit event
    if (createdCount > 0 || updatedCount > 0) {
        recordAuditEvent({
            action: "TEACHER_BATCH_UPLOAD",
            action_category: "Administrative",
            entity_type: "Teacher",
            entity_id: `BATCH-${Date.now()}`,
            operator_name: operator,
            operator_id: "USR-102",
            description: `Excel batch upload: ${createdCount} teachers created, ${updatedCount} teachers updated.`,
            severity: "Success",
            details: { total: items.length, createdCount, updatedCount, errorCount },
        }).catch(() => { });
    }
    return {
        success: true,
        message: `Batch processed: ${createdCount} new teachers registered, ${updatedCount} profiles updated. (${errorCount} errors)`,
        total: items.length,
        createdCount,
        updatedCount,
        errorCount,
        errors,
        data: processedRecords,
    };
};
/**
 * Create a new teacher record
 */
export const createTeacher = async (payload, operator = "Miss Hina") => {
    const teacher_id = payload.teacher_id?.trim() || (await getNextTeacherId());
    // Check if teacher_id already exists
    const existing = await Teacher.findOne({ teacher_id });
    if (existing) {
        return {
            success: false,
            message: `Teacher with ID "${teacher_id}" already exists.`,
            data: null,
        };
    }
    let assigned_classes = [];
    if (Array.isArray(payload.assigned_classes)) {
        assigned_classes = payload.assigned_classes;
    }
    else if (typeof payload.assigned_classes === "string" && payload.assigned_classes.trim()) {
        assigned_classes = payload.assigned_classes.split(",").map((c) => c.trim()).filter(Boolean);
    }
    const teacher = new Teacher({
        teacher_id,
        name: payload.name.trim(),
        father_or_husband_name: payload.father_or_husband_name?.trim() || "",
        cnic: payload.cnic?.trim() || "",
        phone: payload.phone?.trim() || "",
        email: payload.email?.trim() || "",
        qualification: payload.qualification?.trim() || "",
        designation: payload.designation?.trim() || "Teacher",
        subject_specialization: payload.subject_specialization?.trim() || "",
        assigned_classes,
        joining_date: payload.joining_date ? new Date(payload.joining_date) : new Date(),
        monthly_base_salary: Math.max(0, parseNumber(payload.monthly_base_salary, 0)),
        status: payload.status === "Left" ? "Left" : "Active",
        left_date: payload.status === "Left" ? new Date() : null,
        address: payload.address?.trim() || "",
        bank_account_info: payload.bank_account_info?.trim() || "Cash",
        notes: payload.notes || "",
    });
    const saved = await teacher.save();
    // Log in Audit Trail
    recordAuditEvent({
        action: "TEACHER_CREATED",
        action_category: "Administrative",
        entity_type: "Teacher",
        entity_id: saved.teacher_id,
        operator_name: operator,
        operator_id: "USR-102",
        description: `Teacher ${saved.name} (ID #${saved.teacher_id}) registered with salary PKR ${saved.monthly_base_salary}.`,
        severity: "Success",
        details: { teacher_id: saved.teacher_id, name: saved.name, designation: saved.designation, salary: saved.monthly_base_salary },
    }).catch(() => { });
    return {
        success: true,
        message: `Teacher ${saved.name} (ID #${saved.teacher_id}) successfully created.`,
        data: saved,
    };
};
/**
 * Fetch paginated teachers with search and filters
 */
export const fetchTeachers = async (params = {}) => {
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 10);
    const skip = (page - 1) * limit;
    const query = {};
    if (params.status && params.status.toLowerCase() !== "all") {
        query.status = { $regex: new RegExp(`^${escapeRegex(params.status)}$`, "i") };
    }
    if (params.designation && params.designation.toLowerCase() !== "all") {
        query.designation = { $regex: new RegExp(`^${escapeRegex(params.designation)}$`, "i") };
    }
    if (params.q && params.q.trim()) {
        const safeQ = escapeRegex(params.q.trim());
        query.$or = [
            { teacher_id: { $regex: safeQ, $options: "i" } },
            { name: { $regex: safeQ, $options: "i" } },
            { phone: { $regex: safeQ, $options: "i" } },
            { cnic: { $regex: safeQ, $options: "i" } },
            { subject_specialization: { $regex: safeQ, $options: "i" } },
            { designation: { $regex: safeQ, $options: "i" } },
        ];
    }
    const [data, total] = await Promise.all([
        Teacher.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Teacher.countDocuments(query),
    ]);
    return {
        success: true,
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
        count: data.length,
    };
};
/**
 * Get teacher by MongoDB ID or teacher_id
 */
export const getTeacherById = async (idOrTeacherId) => {
    let teacher = null;
    if (idOrTeacherId.match(/^[0-9a-fA-F]{24}$/)) {
        teacher = await Teacher.findById(idOrTeacherId).lean();
    }
    if (!teacher) {
        teacher = await Teacher.findOne({ teacher_id: idOrTeacherId.trim() }).lean();
    }
    if (!teacher) {
        return {
            success: false,
            message: `Teacher with identifier "${idOrTeacherId}" not found.`,
            data: null,
        };
    }
    return {
        success: true,
        data: teacher,
    };
};
/**
 * Update teacher profile
 */
export const updateTeacher = async (idOrTeacherId, rawUpdates, operator = "Portal Administrator", skipAudit = false) => {
    const trimmed = String(idOrTeacherId || "").trim();
    const filter = /^[0-9a-fA-F]{24}$/.test(trimmed)
        ? { _id: trimmed }
        : { teacher_id: trimmed };
    const updates = {};
    const allowedStringFields = [
        "name",
        "father_or_husband_name",
        "cnic",
        "phone",
        "email",
        "qualification",
        "designation",
        "subject_specialization",
        "address",
        "bank_account_info",
        "notes",
    ];
    for (const field of allowedStringFields) {
        if (typeof rawUpdates[field] === "string") {
            updates[field] = rawUpdates[field].trim();
        }
    }
    if (rawUpdates.monthly_base_salary !== undefined) {
        const parsedSalary = parseNumber(rawUpdates.monthly_base_salary, NaN);
        if (!Number.isFinite(parsedSalary) || parsedSalary < 0) {
            return {
                success: false,
                message: "monthly_base_salary must be a valid non-negative number.",
                data: null,
            };
        }
        updates.monthly_base_salary = parsedSalary;
    }
    if (typeof rawUpdates.assigned_classes === "string") {
        updates.assigned_classes = rawUpdates.assigned_classes
            .split(",")
            .map((c) => c.trim())
            .filter(Boolean);
    }
    else if (Array.isArray(rawUpdates.assigned_classes)) {
        updates.assigned_classes = rawUpdates.assigned_classes
            .map((c) => String(c).trim())
            .filter(Boolean);
    }
    if (rawUpdates.joining_date !== undefined && rawUpdates.joining_date !== "") {
        const jd = new Date(rawUpdates.joining_date);
        if (!isNaN(jd.getTime()))
            updates.joining_date = jd;
    }
    if (rawUpdates.status) {
        const isLeft = rawUpdates.status.toLowerCase() === "left";
        updates.status = isLeft ? "Left" : "Active";
        updates.left_date = isLeft ? new Date() : null;
    }
    const updated = await Teacher.findOneAndUpdate(filter, { $set: updates }, { new: true, runValidators: true });
    if (!updated) {
        return {
            success: false,
            message: `Teacher with identifier "${trimmed}" not found.`,
            data: null,
        };
    }
    if (!skipAudit) {
        await recordAuditEvent({
            action: "TEACHER_UPDATED",
            action_category: "Faculty",
            entity_type: "Teacher",
            entity_id: updated.teacher_id,
            operator_name: operator,
            operator_id: "SYSTEM-PORTAL",
            description: `Teacher ${updated.name} (ID #${updated.teacher_id}) profile updated.`,
            severity: "Info",
            details: updates,
        });
    }
    return {
        success: true,
        message: `Teacher ${updated.name} (ID #${updated.teacher_id}) updated successfully.`,
        data: updated,
    };
};
/**
 * Toggle teacher active/left lifecycle status (logs a single canonical audit event)
 */
export const toggleTeacherStatus = async (idOrTeacherId, targetStatus, operator = "Portal Administrator") => {
    const isLeft = targetStatus.toLowerCase() === "left";
    const res = await updateTeacher(idOrTeacherId, {
        status: isLeft ? "Left" : "Active",
    }, operator, true);
    if (res.success && res.data) {
        await recordAuditEvent({
            action: isLeft ? "TEACHER_LEFT" : "TEACHER_REACTIVATED",
            action_category: "Faculty",
            entity_type: "Teacher",
            entity_id: res.data.teacher_id,
            operator_name: operator,
            operator_id: "SYSTEM-PORTAL",
            description: isLeft
                ? `Faculty member ${res.data.name} (ID #${res.data.teacher_id}) marked as Left.`
                : `Faculty member ${res.data.name} (ID #${res.data.teacher_id}) reactivated to Active.`,
            severity: isLeft ? "Warning" : "Success",
            details: { teacher_id: res.data.teacher_id, newStatus: res.data.status },
        });
    }
    return res;
};
/**
 * Delete a teacher record (protected if payroll history exists)
 */
export const deleteTeacher = async (idOrTeacherId, operator = "Portal Administrator") => {
    const trimmed = String(idOrTeacherId || "").trim();
    const teacher = /^[0-9a-fA-F]{24}$/.test(trimmed)
        ? await Teacher.findById(trimmed)
        : await Teacher.findOne({ teacher_id: trimmed });
    if (!teacher) {
        return {
            success: false,
            statusCode: 404,
            message: `Teacher with identifier "${trimmed}" not found.`,
            data: null,
        };
    }
    const salaryCount = await Salary.countDocuments({ teacher_id: teacher.teacher_id });
    if (salaryCount > 0) {
        return {
            success: false,
            statusCode: 409,
            message: `Cannot permanently delete ${teacher.name} (${teacher.teacher_id}) because ${salaryCount} payroll slip(s) exist. Mark teacher as "Left" instead.`,
            data: null,
        };
    }
    await Teacher.deleteOne({ _id: teacher._id });
    await recordAuditEvent({
        action: "TEACHER_DELETED",
        action_category: "Faculty",
        entity_type: "Teacher",
        entity_id: teacher.teacher_id,
        operator_name: operator,
        operator_id: "SYSTEM-PORTAL",
        description: `Teacher ${teacher.name} (ID #${teacher.teacher_id}) removed from system.`,
        severity: "Critical",
    });
    return {
        success: true,
        message: `Teacher ${teacher.name} (ID #${teacher.teacher_id}) successfully deleted.`,
        data: teacher,
    };
};
/**
 * Compute aggregate teacher statistics
 */
export const computeTeacherStats = async () => {
    const [total, active, left, salaryAgg, designationBreakdown] = await Promise.all([
        Teacher.countDocuments(),
        Teacher.countDocuments({ status: "Active" }),
        Teacher.countDocuments({ status: "Left" }),
        Teacher.aggregate([
            { $match: { status: "Active" } },
            { $group: { _id: null, totalMonthlySalary: { $sum: "$monthly_base_salary" } } },
        ]),
        Teacher.aggregate([
            { $group: { _id: "$designation", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
        ]),
    ]);
    return {
        total,
        active,
        left,
        totalMonthlyPayroll: salaryAgg[0]?.totalMonthlySalary || 0,
        designationBreakdown,
    };
};
//# sourceMappingURL=teacher.service.js.map