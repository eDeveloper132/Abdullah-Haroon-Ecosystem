import { connectDB } from "../db/mongoose.js";
import { sanitizeFee, validateFee, saveFeeOrSkip, processBatchFees, fetchFeeList, computeFeeStats, deleteFeeById, updateFeeById, batchDeleteFees, } from "../services/fee.service.js";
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
 * Fetch list of configured fee structures with pagination and search
 */
export const getFeeStructures = async (req, res) => {
    try {
        await connectDB();
        const page = Math.max(1, parseInt(String(req.query.page || "1"), 10));
        const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || "20"), 10)));
        const q = req.query.q ? String(req.query.q).trim() : undefined;
        const result = await fetchFeeList(page, limit, q);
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
 * DELETE /api/fee/:id
 * Delete a fee structure record by ID or class name
 */
export const deleteFeeStructure = async (req, res) => {
    try {
        await connectDB();
        const rawId = req.params.id;
        const id = Array.isArray(rawId) ? rawId[0] : rawId;
        if (!id) {
            res.status(400).json({
                success: false,
                message: "Fee structure ID or class name parameter is required.",
            });
            return;
        }
        const result = await deleteFeeById(id);
        if (!result.success) {
            res.status(404).json(result);
            return;
        }
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in deleteFeeStructure controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to delete fee structure.",
        });
    }
};
/**
 * PUT /api/fee/:id
 * Update a class fee structure
 */
export const updateFeeStructure = async (req, res) => {
    try {
        await connectDB();
        const rawId = req.params.id;
        const id = Array.isArray(rawId) ? rawId[0] : rawId;
        if (!id) {
            res.status(400).json({
                success: false,
                message: "Fee structure ID or class name parameter is required.",
            });
            return;
        }
        const updates = req.body;
        const result = await updateFeeById(id, updates);
        if (!result.success) {
            res.status(404).json(result);
            return;
        }
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in updateFeeStructure controller:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to update fee structure.",
        });
    }
};
/**
 * POST /api/fee/batch-delete
 * Bulk delete fee structures
 */
export const batchDeleteFeesHandler = async (req, res) => {
    try {
        await connectDB();
        const { ids } = req.body || {};
        if (!Array.isArray(ids) || ids.length === 0) {
            res.status(400).json({
                success: false,
                message: "Array of fee structure IDs or class names is required.",
            });
            return;
        }
        const result = await batchDeleteFees(ids);
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in batchDeleteFeesHandler:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to execute batch deletion of fee structures.",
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