import express from "express";
import { uploadFeeData, getFeeStructures, getFeeStats, deleteFeeStructure, updateFeeStructure, batchDeleteFeesHandler, } from "../controllers/fee.controller.js";
const router = express.Router();
// Upload fee data (single class fee or batch)
router.post("/upload", uploadFeeData);
// Fetch fee structures with pagination and search
router.get("/list", getFeeStructures);
// Fetch fee stats
router.get("/stats", getFeeStats);
// Batch delete fee structures
router.post("/batch-delete", batchDeleteFeesHandler);
// Update fee structure
router.put("/:id", updateFeeStructure);
// Delete fee structure
router.delete("/:id", deleteFeeStructure);
export default router;
//# sourceMappingURL=fee.route.js.map