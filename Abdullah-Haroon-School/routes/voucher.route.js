import express from "express";
import { generateVouchersHandler, listVouchersHandler, collectFeeHandler, voucherStatsHandler, deleteVoucherHandler, batchDeleteVouchersHandler, reverseFeeHandler, createSingleVoucherHandler, listReceiptsHandler, } from "../controllers/voucher.controller.js";
const router = express.Router();
// Step 3: One-Click Bulk Monthly Voucher Generation
router.post("/generate", generateVouchersHandler);
// Create single manual voucher
router.post("/create-single", createSingleVoucherHandler);
// Step 4: Class-wise voucher querying (for viewing and printing)
router.get("/list", listVouchersHandler);
// Step 5: Fee Collection & Receipt generation
router.post("/collect", collectFeeHandler);
// Payment reversal / refund
router.post("/reverse", reverseFeeHandler);
// Receipts listing
router.get("/receipts", listReceiptsHandler);
// Aggregate stats (Billed, Collected, Pending, Exempt)
router.get("/stats", voucherStatsHandler);
// Batch delete vouchers
router.post("/batch-delete", batchDeleteVouchersHandler);
// Delete voucher
router.delete("/:id", deleteVoucherHandler);
export default router;
//# sourceMappingURL=voucher.route.js.map