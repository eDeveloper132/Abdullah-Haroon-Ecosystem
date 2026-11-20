import express from "express";
import { generateVouchersHandler, listVouchersHandler, collectFeeHandler, voucherStatsHandler, deleteVoucherHandler, } from "../controllers/voucher.controller.js";
const router = express.Router();
// Step 3: One-Click Bulk Monthly Voucher Generation
router.post("/generate", generateVouchersHandler);
// Step 4: Class-wise voucher querying (for viewing and printing)
router.get("/list", listVouchersHandler);
// Step 5: Fee Collection & Receipt generation
router.post("/collect", collectFeeHandler);
// Aggregate stats (Billed, Collected, Pending, Exempt)
router.get("/stats", voucherStatsHandler);
// Delete voucher
router.delete("/:id", deleteVoucherHandler);
export default router;
//# sourceMappingURL=voucher.route.js.map