import express from "express";
import { uploadFeeData, getFeeStructures, getFeeStats, } from "../controllers/fee.controller.js";
const router = express.Router();
// Upload fee data (single class fee or batch)
router.post("/upload", uploadFeeData);
// Fetch fee structures
router.get("/list", getFeeStructures);
// Fetch fee stats
router.get("/stats", getFeeStats);
export default router;
//# sourceMappingURL=fee.route.js.map