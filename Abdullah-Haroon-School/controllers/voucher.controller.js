import { generateMonthlyVouchers, collectFee, fetchVouchers, computeVoucherStats, deleteVoucherById, batchDeleteVouchers, reverseFeeCollection, createSingleVoucher, fetchReceipts, getStudentPendingMonthsSummary, } from "../services/voucher.service.js";
/**
 * POST /api/vouchers/generate
 * One-Click Bulk Monthly Voucher Generation (supports "month_only" and "gross")
 */
export const generateVouchersHandler = async (req, res) => {
    try {
        const { billingMonth, dueDayOverride, voucher_mode } = req.body || {};
        const result = await generateMonthlyVouchers({
            billingMonth,
            voucher_mode,
            dueDayOverride,
            userId: req.operator?.id,
            operatorName: req.operator?.name,
        });
        const modeLabel = result.voucherMode === "month_only" ? "month-only" : "gross";
        res.status(200).json({
            success: true,
            message: `Successfully generated ${result.generatedCount} ${modeLabel} fee vouchers for ${result.billingMonth} (${result.exemptCount} exempt, ${result.skippedCount} already existed).`,
            result,
        });
    }
    catch (error) {
        console.error("Error generating monthly vouchers:", error);
        const status = error?.statusCode === 400 ? 400 : 500;
        res.status(status).json({
            success: false,
            message: status === 400
                ? error.message
                : "Failed to generate monthly vouchers.",
        });
    }
};
/**
 * GET /api/vouchers/list
 */
export const listVouchersHandler = async (req, res) => {
    try {
        const billingMonth = req.query.billingMonth
            ? String(req.query.billingMonth).trim()
            : undefined;
        const class_name = req.query.class_name
            ? String(req.query.class_name).trim()
            : undefined;
        const section = req.query.section
            ? String(req.query.section).trim()
            : undefined;
        const status = req.query.status
            ? String(req.query.status).trim()
            : undefined;
        const q = req.query.q ? String(req.query.q).trim() : undefined;
        const page = Number.parseInt(String(req.query.page || "1"), 10);
        const limit = Number.parseInt(String(req.query.limit || "50"), 10);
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
            message: "Failed to retrieve vouchers.",
        });
    }
};
/**
 * POST /api/vouchers/collect
 * Uses server-verified operator context and authoritative server timestamp.
 */
export const collectFeeHandler = async (req, res) => {
    try {
        const { voucher_no, gr_number, payment_amount, payment_method, notes, billingMonth, } = req.body || {};
        const target = voucher_no || gr_number;
        if (!target || typeof target !== "string") {
            res.status(400).json({
                success: false,
                message: "Either voucher_no or gr_number is required to collect fee.",
            });
            return;
        }
        const result = await collectFee(target, {
            operatorId: req.operator?.id,
            operatorName: req.operator?.name,
            payment_amount: payment_amount !== undefined && payment_amount !== null && payment_amount !== ""
                ? Number(payment_amount)
                : undefined,
            payment_method: typeof payment_method === "string" ? payment_method : undefined,
            notes: typeof notes === "string" ? notes : undefined,
            billingMonth: typeof billingMonth === "string" ? billingMonth : undefined,
        });
        if (!result.success) {
            res.status(400).json(result);
            return;
        }
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error collecting fee payment:", error);
        const status = error?.statusCode === 409 ? 409 : 500;
        res.status(status).json({
            success: false,
            message: status === 409
                ? error.message
                : "Failed to process fee collection.",
        });
    }
};
/**
 * GET /api/vouchers/stats
 */
export const voucherStatsHandler = async (req, res) => {
    try {
        const billingMonth = req.query.billingMonth
            ? String(req.query.billingMonth).trim()
            : undefined;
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
            message: "Failed to compute voucher statistics.",
        });
    }
};
/**
 * DELETE /api/vouchers/:id
 */
export const deleteVoucherHandler = async (req, res) => {
    try {
        const rawId = req.params.id;
        const id = Array.isArray(rawId) ? rawId[0] : rawId;
        if (!id) {
            res.status(400).json({
                success: false,
                message: "Voucher ID or voucher number parameter is required.",
            });
            return;
        }
        const result = await deleteVoucherById(id, req.operator);
        if (!result.success) {
            res.status(result.statusCode || 404).json(result);
            return;
        }
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in deleteVoucherHandler:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete fee voucher.",
        });
    }
};
/**
 * POST /api/vouchers/batch-delete
 */
export const batchDeleteVouchersHandler = async (req, res) => {
    try {
        const { ids } = req.body || {};
        if (!Array.isArray(ids) || ids.length === 0) {
            res.status(400).json({
                success: false,
                message: "Array of voucher IDs or voucher numbers is required.",
            });
            return;
        }
        const result = await batchDeleteVouchers(ids, req.operator);
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in batchDeleteVouchersHandler:", error);
        res.status(500).json({
            success: false,
            message: "Failed to execute batch deletion of vouchers.",
        });
    }
};
/**
 * POST /api/vouchers/reverse
 */
export const reverseFeeHandler = async (req, res) => {
    try {
        const { target, reason } = req.body || {};
        if (!target || typeof target !== "string") {
            res.status(400).json({
                success: false,
                message: "Voucher number, receipt number, or ID is required for reversal.",
            });
            return;
        }
        const result = await reverseFeeCollection(target, {
            operatorId: req.operator?.id,
            operatorName: req.operator?.name,
            reason: typeof reason === "string" ? reason : undefined,
        });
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
            message: "Failed to reverse fee collection.",
        });
    }
};
/**
 * POST /api/vouchers/create-single
 */
export const createSingleVoucherHandler = async (req, res) => {
    try {
        const body = req.body || {};
        if (!body.gr_number ||
            typeof body.gr_number !== "string" ||
            !body.billing_month ||
            typeof body.billing_month !== "string") {
            res.status(400).json({
                success: false,
                message: "gr_number and billing_month (YYYY-MM) are required.",
            });
            return;
        }
        const result = await createSingleVoucher({
            gr_number: body.gr_number,
            billing_month: body.billing_month,
            voucher_mode: typeof body.voucher_mode === "string" ? body.voucher_mode : undefined,
            pending_months: Array.isArray(body.pending_months) ? body.pending_months : undefined,
            due_date: typeof body.due_date === "string" ? body.due_date : undefined,
            notes: typeof body.notes === "string" ? body.notes : undefined,
            userId: req.operator?.id,
            operatorName: req.operator?.name,
        });
        if (!result.success) {
            res.status(400).json(result);
            return;
        }
        res.status(201).json(result);
    }
    catch (error) {
        console.error("Error in createSingleVoucherHandler:", error);
        const status = error?.statusCode === 400 ? 400 : 500;
        res.status(status).json({
            success: false,
            message: status === 400 ? error.message : "Failed to create single voucher.",
        });
    }
};
/**
 * GET /api/vouchers/pending-months?gr_number=...
 * Read-only preview of a student's pending/paid months for single month-only or gross voucher issuance
 */
export const getStudentPendingMonthsHandler = async (req, res) => {
    try {
        const grNumber = req.query.gr_number ? String(req.query.gr_number).trim() : "";
        if (!grNumber) {
            res.status(400).json({
                success: false,
                message: "gr_number query parameter is required.",
            });
            return;
        }
        const result = await getStudentPendingMonthsSummary(grNumber);
        if (!result.success) {
            res.status(404).json(result);
            return;
        }
        res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in getStudentPendingMonthsHandler:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load student pending months.",
        });
    }
};
/**
 * GET /api/vouchers/receipts
 */
export const listReceiptsHandler = async (req, res) => {
    try {
        const page = Number.parseInt(String(req.query.page || "1"), 10);
        const limit = Number.parseInt(String(req.query.limit || "25"), 10);
        const q = req.query.q ? String(req.query.q).trim() : undefined;
        const billingMonth = req.query.billingMonth
            ? String(req.query.billingMonth).trim()
            : undefined;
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
            message: "Failed to fetch receipts.",
        });
    }
};
//# sourceMappingURL=voucher.controller.js.map