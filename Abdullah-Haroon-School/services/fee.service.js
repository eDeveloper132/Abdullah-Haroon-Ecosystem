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
 * Fetch list of fee structures
 */
export const fetchFeeList = async () => {
    const data = await FeeStructure.find().sort({ class_name: 1 }).lean();
    return {
        data,
        count: data.length,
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