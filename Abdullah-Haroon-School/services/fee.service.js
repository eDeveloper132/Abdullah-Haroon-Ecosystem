import { FeeStructure } from "../models/fee.model.js";
import { escapeRegex, parseBoolean, parseDate, parseNumber } from "../utils/parsers.js";
/**
 * Sanitize and normalize fee structure payload
 */
export const sanitizeFee = (payload) => {
    const class_name = payload.class_name ? String(payload.class_name).trim() : "";
    const monthly_tuition_fee = parseNumber(payload.monthly_tuition_fee, 0);
    const admission_fee = parseNumber(payload.admission_fee, 0);
    const due_day_of_month = Math.min(31, Math.max(1, parseNumber(payload.due_day_of_month, 10)));
    const late_fee_amount = parseNumber(payload.late_fee_amount, 0);
    const student_type = payload.student_type ? String(payload.student_type).trim() : undefined;
    const fee_exempt = payload.fee_exempt !== undefined && payload.fee_exempt !== null && payload.fee_exempt !== ""
        ? parseBoolean(payload.fee_exempt)
        : undefined;
    const status = payload.status ? String(payload.status).trim() : undefined;
    const admission_date = parseDate(payload.admission_date);
    return {
        class_name,
        monthly_tuition_fee,
        admission_fee,
        due_day_of_month,
        late_fee_amount,
        student_type,
        fee_exempt,
        status,
        admission_date,
    };
};
/**
 * Validate fee structure
 */
export const validateFee = (data) => {
    const missing = [];
    if (!data.class_name)
        missing.push("class_name");
    return missing;
};
/**
 * Save fee structure or skip if duplicate class_name exists
 */
export const saveFeeOrSkip = async (feeData) => {
    const existing = await FeeStructure.findOne({
        class_name: { $regex: new RegExp(`^${escapeRegex(feeData.class_name)}$`, "i") },
    });
    if (existing) {
        return {
            action: "skipped",
            isDuplicate: true,
            skipped: true,
            message: `Class "${feeData.class_name}" ka fee structure pehle se database mein mojood hai. Is record ko chhorr kar agla pick kar liya gaya.`,
            data: existing,
        };
    }
    try {
        const newFee = new FeeStructure(feeData);
        const saved = await newFee.save();
        return {
            action: "created",
            isDuplicate: false,
            skipped: false,
            message: `Class "${feeData.class_name}" ka fee structure successfully save ho gaya.`,
            data: saved,
        };
    }
    catch (err) {
        if (err.code === 11000) {
            return {
                action: "skipped",
                isDuplicate: true,
                skipped: true,
                message: `Class "${feeData.class_name}" ka fee structure pehle se database mein mojood hai. Skip kar diya gaya.`,
                data: null,
            };
        }
        throw err;
    }
};
/**
 * Batch process fee structures
 */
export const processBatchFees = async (items) => {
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
            const feeData = sanitizeFee(item);
            const missing = validateFee(feeData);
            if (missing.length > 0) {
                results.failCount++;
                results.errors.push({
                    class_name: "N/A",
                    error: `Missing required: ${missing.join(", ")}`,
                });
                continue;
            }
            const res = await saveFeeOrSkip(feeData);
            if (res.action === "skipped") {
                results.skippedCount++;
                results.skipped.push({
                    class_name: feeData.class_name,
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
                class_name: item?.class_name || "N/A",
                error: err.message || "Failed to save fee structure",
            });
        }
    }
    return results;
};
/**
 * Fetch list of fee structures with pagination and search
 */
export const fetchFeeList = async (page = 1, limit = 20, q) => {
    const query = {};
    if (q && q.trim()) {
        const safeQ = escapeRegex(q.trim());
        query.$or = [
            { class_name: { $regex: safeQ, $options: "i" } },
            { student_type: { $regex: safeQ, $options: "i" } },
        ];
    }
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
        FeeStructure.find(query).sort({ class_name: 1 }).skip(skip).limit(limit).lean(),
        FeeStructure.countDocuments(query),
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
 * Delete a fee structure record by MongoDB ID or class name
 */
export const deleteFeeById = async (idOrClass) => {
    let deleted = null;
    if (idOrClass.match(/^[0-9a-fA-F]{24}$/)) {
        deleted = await FeeStructure.findByIdAndDelete(idOrClass);
    }
    if (!deleted) {
        deleted = await FeeStructure.findOneAndDelete({
            class_name: { $regex: new RegExp(`^${escapeRegex(idOrClass.trim())}$`, "i") },
        });
    }
    if (!deleted) {
        return {
            success: false,
            message: `Fee structure with identifier "${idOrClass}" not found.`,
            data: null,
        };
    }
    return {
        success: true,
        message: `Fee structure for class "${deleted.class_name}" successfully deleted.`,
        data: deleted,
    };
};
/**
 * Update a fee structure by ID or class name
 */
export const updateFeeById = async (idOrClass, updates) => {
    let filter = {
        class_name: { $regex: new RegExp(`^${escapeRegex(idOrClass.trim())}$`, "i") },
    };
    if (idOrClass.match(/^[0-9a-fA-F]{24}$/)) {
        filter = { _id: idOrClass };
    }
    if (updates.monthly_tuition_fee !== undefined) {
        updates.monthly_tuition_fee = parseNumber(updates.monthly_tuition_fee, 0);
    }
    if (updates.admission_fee !== undefined) {
        updates.admission_fee = parseNumber(updates.admission_fee, 0);
    }
    if (updates.due_day_of_month !== undefined) {
        updates.due_day_of_month = Math.min(31, Math.max(1, parseNumber(updates.due_day_of_month, 10)));
    }
    if (updates.late_fee_amount !== undefined) {
        updates.late_fee_amount = parseNumber(updates.late_fee_amount, 0);
    }
    const updated = await FeeStructure.findOneAndUpdate(filter, { $set: updates }, { new: true, runValidators: true });
    if (!updated) {
        return {
            success: false,
            message: `Fee structure with identifier "${idOrClass}" not found.`,
            data: null,
        };
    }
    return {
        success: true,
        message: `Fee structure for class "${updated.class_name}" successfully updated.`,
        data: updated,
    };
};
/**
 * Bulk delete fee structures by array of IDs or class names
 */
export const batchDeleteFees = async (idsOrClasses) => {
    if (!Array.isArray(idsOrClasses) || idsOrClasses.length === 0) {
        return {
            success: false,
            deletedCount: 0,
            message: "No fee structure IDs provided for batch deletion.",
        };
    }
    const objectIds = idsOrClasses.filter((id) => id.match(/^[0-9a-fA-F]{24}$/));
    const classNames = idsOrClasses.map((c) => c.trim());
    const result = await FeeStructure.deleteMany({
        $or: [
            { _id: { $in: objectIds } },
            { class_name: { $in: classNames } },
        ],
    });
    return {
        success: true,
        deletedCount: result.deletedCount || 0,
        message: `Successfully deleted ${result.deletedCount || 0} fee structure(s).`,
    };
};
/**
 * Compute aggregate fee stats
 */
export const computeFeeStats = async () => {
    const structures = await FeeStructure.find().lean();
    const totalClasses = structures.length;
    const totalMonthlyProjected = structures.reduce((sum, item) => sum + (item.monthly_tuition_fee || 0), 0);
    const avgMonthlyFee = totalClasses > 0 ? Math.round(totalMonthlyProjected / totalClasses) : 0;
    return {
        totalClasses,
        totalMonthlyProjected,
        avgMonthlyFee,
        structures,
    };
};
//# sourceMappingURL=fee.service.js.map