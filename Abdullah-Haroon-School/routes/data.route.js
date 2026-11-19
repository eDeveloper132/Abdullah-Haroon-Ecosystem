import express from "express";
import { uploadData, getStudents, getStudentStats } from "../controllers/data.controller.js";
const router = express.Router();
// Upload student data (single student or array)
router.post("/upload", uploadData);
// Fetch saved students with filters & pagination
router.get("/students", getStudents);
// Fetch students stats
router.get("/stats", getStudentStats);
export default router;
//# sourceMappingURL=data.route.js.map