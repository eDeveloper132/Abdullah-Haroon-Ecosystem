import express from "express";
import { uploadFeeData, getFeeStructures, getFeeStats, deleteFeeStructure, } from "../controllers/fee.controller.js";
const router = express.Router();
// Upload fee data (single class fee or batch)
router.post("/upload", uploadFeeData);
// Fetch fee structures with pagination and search
router.get("/list", getFeeStructures);
// Fetch fee stats
router.get("/stats", getFeeStats);
// Delete fee structure
router.delete("/:id", deleteFeeStructure);
export default router;
//# sourceMappingURL=fee.route.js.map