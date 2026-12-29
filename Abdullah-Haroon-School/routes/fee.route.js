import express from "express";
import { uploadFeeData, getFeeStructures, getFeeStats, deleteFeeStructure, updateFeeStructure, batchDeleteFeesHandler, } from "../controllers/fee.controller.js";
import { requireRole } from "../middleware/security.middleware.js";
const router = express.Router();
// Upload fee data (single class fee or batch) — Admin ONLY
router.post("/upload", requireRole("admin"), uploadFeeData);
// Fetch fee structures with pagination and search (Admin, Cashier, Student)
router.get("/list", getFeeStructures);
// Fetch fee stats (Admin, Cashier, Student)
router.get("/stats", getFeeStats);
// Batch delete fee structures — Admin ONLY
router.post("/batch-delete", requireRole("admin"), batchDeleteFeesHandler);
// Update fee structure — Admin ONLY
router.put("/:id", requireRole("admin"), updateFeeStructure);
// Delete fee structure — Admin ONLY
router.delete("/:id", requireRole("admin"), deleteFeeStructure);
export default router;
//# sourceMappingURL=fee.route.js.map