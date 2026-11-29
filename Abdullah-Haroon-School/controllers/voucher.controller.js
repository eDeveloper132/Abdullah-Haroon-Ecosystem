import { connectDB } from "../db/mongoose.js";
import { generateMonthlyVouchers, collectFee, fetchVouchers, computeVoucherStats, deleteVoucherById, batchDeleteVouchers, reverseFeeCollection, createSingleVoucher, fetchReceipts, } from "../services/voucher.service.js";
/**
 * POST /api/vouchers/generate
 * One-Click Bulk Monthly Voucher Generation
 */
export const generateVouchersHandler = async (req, res) => {
    try {
        await connectDB();
        const { billingMonth, dueDayOverride, userId } = req.body || {};
        const result = await generateMonthlyVouchers({
            billingMonth,
            dueDayOverride,
            userId,
        });
        res.status(200).json({
            success: true,
            message: `Successfully generated ${result.generatedCount} fee vouchers for ${result.billingMonth} (${result.exemptCount} exempt, ${result.skippedCount} already existed).`,
            result,
        });
    }
    catch (error) {
        console.error("Error generating monthly vouchers:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to generate monthly vouchers.",
        });
    }
};
/**
 * GET /api/vouchers/list
 * Fetch vouchers with class, section, status, search filtering, and printing sort
 */
export const listVouchersHandler = async (req, res) => {
    try {
        await connectDB();
        const billingMonth = req.query.billingMonth ? String(req.query.billingMonth).trim() : undefined;
        const class_name = req.query.class_name ? String(req.query.class_name).trim() : undefined;
        const section = req.query.section ? String(req.query.section).trim() : undefined;
        const status = req.query.status ? String(req.query.status).trim() : undefined;
        const q = req.query.q ? String(req.query.q).trim() : undefined;
        const page = parseInt(String(req.query.page || "1"), 10);
        const limit = parseInt(String(req.query.limit || "50"), 10);
        const result = await fetchVouchers({
            billingMonth,
            class_name,
            section,
            status,
            q,
            page,
            limit,
        });
        res.status(200).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error("Error listing vouchers:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to retrieve vouchers.",
        });
    }
};
/**
 * POST /api/vouchers/collect
 * Fee Collection & Digital Receipt Generation (REC-YYYYMM-XXX)
 */
export const collectFeeHandler = async (req, res) => {
    try {
        await connectDB();
        const { voucher_no, gr_number, operatorId, operatorName, payment_amount, payment_method, notes, postingDate, billingMonth, } = req.body || {};
        const target = voucher_no || gr_number;
        if (!target) {
            res.status(400).json({
                success: false,
                message: "Either voucher_no or gr_number is required to collect fee.",
            });
            return;
        }
        const result = await collectFee(String(target), {
            operatorId,
            operatorName,
            payment_amount: payment_amount !== undefined ? Number(payment_amount) : undefined,
            payment_method,
            notes,
            postingDate: postingDate ? new Date(postingDate) : new Date(),
            billingMonth,
        });
        if (!result.success) {
            res.status(400).json(result);
            return;
        }
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error collecting fee payment:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to process fee collection.",
        });
    }
};
/**
 * GET /api/vouchers/stats
 * Aggregate voucher metrics (Total billed, collected, arrears, exempt)
 */
export const voucherStatsHandler = async (req, res) => {
    try {
        await connectDB();
        const billingMonth = req.query.billingMonth ? String(req.query.billingMonth).trim() : undefined;
        const stats = await computeVoucherStats(billingMonth);
        res.status(200).json({
            success: true,
            stats,
        });
    }
    catch (error) {
        console.error("Error computing voucher stats:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to compute voucher statistics.",
        });
    }
};
/**
 * DELETE /api/vouchers/:id
 * Delete a fee voucher by ID or voucher number
 */
export const deleteVoucherHandler = async (req, res) => {
    try {
        await connectDB();
        const rawId = req.params.id;
        const id = Array.isArray(rawId) ? rawId[0] : rawId;
        if (!id) {
            res.status(400).json({
                success: false,
                message: "Voucher ID or voucher number parameter is required.",
            });
            return;
        }
        const result = await deleteVoucherById(id);
        if (!result.success) {
            res.status(404).json(result);
            return;
        }
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in deleteVoucherHandler:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to delete fee voucher.",
        });
    }
};
/**
 * POST /api/vouchers/batch-delete
 * Bulk delete vouchers
 */
export const batchDeleteVouchersHandler = async (req, res) => {
    try {
        await connectDB();
        const { ids } = req.body || {};
        if (!Array.isArray(ids) || ids.length === 0) {
            res.status(400).json({
                success: false,
                message: "Array of voucher IDs or voucher numbers is required.",
            });
            return;
        }
        const result = await batchDeleteVouchers(ids);
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in batchDeleteVouchersHandler:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to execute batch deletion of vouchers.",
        });
    }
};
/**
 * POST /api/vouchers/reverse
 * Reverse a fee collection (Cashier Refund / Reversal)
 */
export const reverseFeeHandler = async (req, res) => {
    try {
        await connectDB();
        const { target, operatorId, reason } = req.body || {};
        if (!target) {
            res.status(400).json({
                success: false,
                message: "Voucher number, receipt number, or ID is required for reversal.",
            });
            return;
        }
        const result = await reverseFeeCollection(target, { operatorId, reason });
        if (!result.success) {
            res.status(400).json(result);
            return;
        }
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in reverseFeeHandler:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to reverse fee collection.",
        });
    }
};
/**
 * POST /api/vouchers/create-single
 * Manually issue a single voucher
 */
export const createSingleVoucherHandler = async (req, res) => {
    try {
        await connectDB();
        const payload = req.body || {};
        if (!payload.gr_number || !payload.billing_month) {
            res.status(400).json({
                success: false,
                message: "gr_number and billing_month are required.",
            });
            return;
        }
        const result = await createSingleVoucher(payload);
        if (!result.success) {
            res.status(400).json(result);
            return;
        }
        res.status(201).json(result);
    }
    catch (error) {
        console.error("Error in createSingleVoucherHandler:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to create single voucher.",
        });
    }
};
/**
 * GET /api/vouchers/receipts
 * Fetch paid receipts ledger
 */
export const listReceiptsHandler = async (req, res) => {
    try {
        await connectDB();
        const page = parseInt(String(req.query.page || "1"), 10);
        const limit = parseInt(String(req.query.limit || "25"), 10);
        const q = req.query.q ? String(req.query.q).trim() : undefined;
        const billingMonth = req.query.billingMonth ? String(req.query.billingMonth).trim() : undefined;
        const result = await fetchReceipts({ page, limit, q, billingMonth });
        res.status(200).json({
            success: true,
            ...result,
        });
    }
    catch (error) {
        console.error("Error in listReceiptsHandler:", error);
        res.status(500).json({
            success: false,
            message: error.message || "Failed to fetch receipts.",
        });
    }
};
//# sourceMappingURL=voucher.controller.js.map