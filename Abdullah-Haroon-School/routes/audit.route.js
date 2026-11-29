import express from "express";
import { getAuditLogsHandler, getAuditStatsHandler, verifyIntegrityHandler, } from "../controllers/audit.controller.js";
const router = express.Router();
router.get("/logs", getAuditLogsHandler);
router.get("/stats", getAuditStatsHandler);
router.get("/verify", verifyIntegrityHandler);
export default router;
//# sourceMappingURL=audit.route.js.map