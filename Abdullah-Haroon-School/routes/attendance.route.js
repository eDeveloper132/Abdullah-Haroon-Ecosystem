import express from "express";
import { markAttendanceHandler, getDailyAttendanceHandler, getMonthlyAttendanceSummaryHandler, } from "../controllers/attendance.controller.js";
const router = express.Router();
router.post("/mark", markAttendanceHandler);
router.get("/daily", getDailyAttendanceHandler);
router.get("/monthly-summary", getMonthlyAttendanceSummaryHandler);
export default router;
//# sourceMappingURL=attendance.route.js.map