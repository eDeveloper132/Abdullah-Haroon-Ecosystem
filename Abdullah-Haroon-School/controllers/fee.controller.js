import { FeeStructure } from "../models/fee.model.js";
import { connectDB } from "../db/mongoose.js";
// Helper to parse numbers safely from strings, numbers, or currency representations
const parseNumber = (val, fallback = 0) => {
    if (val === undefined || val === null || val === "")
        return fallback;
    if (typeof val === "number")
        return isNaN(val) ? fallback : val;
    if (typeof val === "string") {
        const clean = val.replace(/[^0-9.-]/g, "").trim();
        if (!clean)
            return fallback;
        const num = parseFloat(clean);
        return isNaN(num) ? fallback : num;
    }
    return fallback;
};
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
const parseDate = (value) => {
    if (!value)
        return null;
    if (value instanceof Date && !isNaN(value.getTime()))
        return value;
    if (typeof value === "number") {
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
// Sanitize and normalize fee structure payload
const sanitizeFee = (payload) => {
    const class_name = payload.class_name ? String(payload.class_name).trim() : "";
    const monthly_tuition_fee = parseNumber(payload.monthly_tuition_fee, 0);
    const admission_fee = parseNumber(payload.admission_fee, 0);
    // Clamped between 1 and 31
    let due_day_of_month = Math.round(parseNumber(payload.due_day_of_month, 10));
    if (due_day_of_month < 1 || due_day_of_month > 31)
        due_day_of_month = 10;
    const late_fee_amount = parseNumber(payload.late_fee_amount, 0);
    const student_type = payload.student_type ? String(payload.student_type).trim() : "regular";
    const fee_exempt = parseBoolean(payload.fee_exempt);
    const status = payload.status ? String(payload.status).trim() : "active";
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
 * POST /api/fee/upload
 * Saves/upserts a class fee structure (single record or array).
 */
export const uploadFeeData = async (req, res) => {
    try {
        await connectDB();
        const body = req.body;
        if (!body || (typeof body !== "object" && !Array.isArray(body))) {
            res.status(400).json({
                success: false,
                message: "Invalid payload. Expected fee structure data object.",
            });
            return;
        }
        // Single fee structure upload (one-by-one from frontend)
        if (!Array.isArray(body)) {
            const feeData = sanitizeFee(body);
            if (!feeData.class_name) {
                res.status(400).json({
                    success: false,
                    message: "class_name is required",
                    data: body,
                });
                return;
            }
            const existing = await FeeStructure.findOne({ class_name: feeData.class_name });
            const action = existing ? "updated" : "created";
            const savedFee = await FeeStructure.findOneAndUpdate({ class_name: feeData.class_name }, feeData, {
                upsert: true,
                new: true,
                runValidators: true,
                setDefaultsOnInsert: true,
            });
            res.status(200).json({
                success: true,
                message: `Fee structure for "${feeData.class_name}" ${action} successfully.`,
                action,
                data: savedFee,
            });
            return;
        }
        // Array batch
        const results = {
            total: body.length,
            successCount: 0,
            failCount: 0,
            errors: [],
        };
        for (const item of body) {
            try {
                const feeData = sanitizeFee(item);
                if (!feeData.class_name) {
                    results.failCount++;
                    results.errors.push({
                        class_name: "N/A",
                        error: "class_name is required",
                    });
                    continue;
                }
                await FeeStructure.findOneAndUpdate({ class_name: feeData.class_name }, feeData, { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true });
                results.successCount++;
            }
            catch (err) {
                results.failCount++;
                results.errors.push({
                    class_name: item?.class_name || "N/A",
                    error: err.message || "Failed to save fee structure",
                });
            }
        }
        res.status(200).json({
            success: true,
            message: `Processed ${results.total} fee records. ${results.successCount} succeeded, ${results.failCount} failed.`,
            summary: results,
        });
    }
    catch (error) {
        console.error("Error in uploadFeeData controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error while saving fee data.",
        });
    }
};
/**
 * GET /api/fee/list
 * Fetches all fee structures.
 */
export const getFeeStructures = async (req, res) => {
    try {
        await connectDB();
        const { q } = req.query;
        const query = {};
        if (q) {
            query.class_name = new RegExp(String(q).trim(), "i");
        }
        const fees = await FeeStructure.find(query).sort({ class_name: 1 });
        res.status(200).json({
            success: true,
            count: fees.length,
            data: fees,
        });
    }
    catch (error) {
        console.error("Error in getFeeStructures controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error while fetching fee structures.",
        });
    }
};
/**
 * GET /api/fee/stats
 * Fee summary statistics.
 */
export const getFeeStats = async (req, res) => {
    try {
        await connectDB();
        const fees = await FeeStructure.find();
        const totalClasses = fees.length;
        const totalMonthly = fees.reduce((acc, f) => acc + (f.monthly_tuition_fee || 0), 0);
        const avgMonthly = totalClasses > 0 ? Math.round(totalMonthly / totalClasses) : 0;
        const totalAdmission = fees.reduce((acc, f) => acc + (f.admission_fee || 0), 0);
        res.status(200).json({
            success: true,
            stats: {
                totalClasses,
                avgMonthlyTuition: avgMonthly,
                totalMonthlyTuitionSum: totalMonthly,
                totalAdmissionFeeSum: totalAdmission,
            },
        });
    }
    catch (error) {
        console.error("Error in getFeeStats controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Internal server error while fetching fee stats.",
        });
    }
};
//# sourceMappingURL=fee.controller.js.map