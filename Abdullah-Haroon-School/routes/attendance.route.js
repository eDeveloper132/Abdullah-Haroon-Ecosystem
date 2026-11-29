import express from "express";
import { markAttendanceHandler, batchUploadAttendanceHandler, getDailyAttendanceHandler, getMonthlyAttendanceSummaryHandler, } from "../controllers/attendance.controller.js";
const router = express.Router();
router.post("/batch-upload", batchUploadAttendanceHandler);
router.post("/mark", markAttendanceHandler);
router.get("/daily", getDailyAttendanceHandler);
router.get("/monthly-summary", getMonthlyAttendanceSummaryHandler);
export default router;
//# sourceMappingURL=attendance.route.js.map