import express from "express";
import { generateVouchersHandler, listVouchersHandler, collectFeeHandler, voucherStatsHandler, deleteVoucherHandler, batchDeleteVouchersHandler, reverseFeeHandler, createSingleVoucherHandler, listReceiptsHandler, getStudentPendingMonthsHandler, } from "../controllers/voucher.controller.js";
import { requireRole } from "../middleware/security.middleware.js";
const router = express.Router();
// Step 3: One-Click Bulk Monthly Voucher Generation (Admin & Cashier)
router.post("/generate", generateVouchersHandler);
// Create single manual voucher (Admin & Cashier)
router.post("/create-single", createSingleVoucherHandler);
// Step 4: Class-wise voucher querying (for viewing and printing)
router.get("/list", listVouchersHandler);
// Step 5: Fee Collection & Receipt generation (Admin & Cashier)
router.post("/collect", collectFeeHandler);
// Payment reversal / refund (Separation of Duties: Admin ONLY)
router.post("/reverse", requireRole("admin"), reverseFeeHandler);
// Pending months preview for single/gross voucher issuance (Admin & Cashier)
router.get("/pending-months", getStudentPendingMonthsHandler);
// Receipts listing
router.get("/receipts", listReceiptsHandler);
// Aggregate stats (Billed, Collected, Pending, Exempt)
router.get("/stats", voucherStatsHandler);
// Batch delete vouchers (Separation of Duties: Admin ONLY)
router.post("/batch-delete", requireRole("admin"), batchDeleteVouchersHandler);
// Delete voucher (Separation of Duties: Admin ONLY)
router.delete("/:id", requireRole("admin"), deleteVoucherHandler);
export default router;
//# sourceMappingURL=voucher.route.js.map