import { connectDB } from "../db/mongoose.js";
import { sanitizeFee, validateFee, saveFeeOrSkip, processBatchFees, fetchFeeList, computeFeeStats, } from "../services/fee.service.js";
/**
 * POST /api/fee/upload
 * Saves class fee structure (single or array).
 * Skips duplicates if class_name already exists.
 */
export const uploadFeeData = async (req, res) => {
    try {
        await connectDB();
        const body = req.body;
        if (!body || (typeof body !== "object" && !Array.isArray(body))) {
            res.status(400).json({
                success: false,
                message: "Invalid payload. Expected fee structure data object or array.",
            });
            return;
        }
        // Single fee structure upload (standard one-by-one from frontend)
        if (!Array.isArray(body)) {
            const feeData = sanitizeFee(body);
            const missing = validateFee(feeData);
            if (missing.length > 0) {
                res.status(400).json({
                    success: false,
                    message: `Missing required field(s): ${missing.join(", ")}`,
                    data: body,
                });
                return;
            }
            const result = await saveFeeOrSkip(feeData);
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
        const summary = await processBatchFees(body);
        res.status(200).json({
            success: true,
            message: `Processed ${summary.total} fee records. ${summary.successCount} saved, ${summary.skippedCount} skipped (duplicates), ${summary.failCount} failed.`,
            summary,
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
 * Fetch list of all configured fee structures
 */
export const getFeeStructures = async (req, res) => {
    try {
        await connectDB();
        const result = await fetchFeeList();
        res.status(200).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error("Error in getFeeStructures controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to retrieve fee structures.",
        });
    }
};
/**
 * GET /api/fee/stats
 * Aggregate metrics for fee structures
 */
export const getFeeStats = async (req, res) => {
    try {
        await connectDB();
        const stats = await computeFeeStats();
        res.status(200).json({
            success: true,
            stats,
        });
    }
    catch (error) {
        console.error("Error in getFeeStats controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to retrieve fee statistics.",
        });
    }
};
//# sourceMappingURL=fee.controller.js.map