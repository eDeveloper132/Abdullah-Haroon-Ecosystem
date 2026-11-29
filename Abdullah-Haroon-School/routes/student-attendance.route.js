import express from "express";
import { getClassStudentAttendanceHandler, markClassStudentAttendanceHandler, batchUploadStudentAttendanceHandler, getStudentMonthlySummaryHandler, } from "../controllers/student-attendance.controller.js";
const router = express.Router();
router.get("/class-sheet", getClassStudentAttendanceHandler);
router.post("/mark", markClassStudentAttendanceHandler);
router.post("/batch-upload", batchUploadStudentAttendanceHandler);
router.get("/monthly-summary", getStudentMonthlySummaryHandler);
export default router;
//# sourceMappingURL=student-attendance.route.js.map