import express from "express";
import { uploadData, getStudents, getStudentStats, deleteStudent, updateStudent, batchDeleteStudentsHandler, } from "../controllers/data.controller.js";
import { uploadFeeData, getFeeStructures, getFeeStats, deleteFeeStructure } from "../controllers/fee.controller.js";
const router = express.Router();
// Upload student data (single student or array)
router.post("/upload", uploadData);
// Fetch saved students with filters & pagination
router.get("/students", getStudents);
// Fetch students stats
router.get("/stats", getStudentStats);
// Batch delete students
router.post("/students/batch-delete", batchDeleteStudentsHandler);
// Update student record
router.put("/students/:id", updateStudent);
// Delete student record
router.delete("/students/:id", deleteStudent);
router.delete("/:id", deleteStudent);
// Alternative endpoints under /api/data for fee
router.post("/fee/upload", uploadFeeData);
router.get("/fee/list", getFeeStructures);
router.get("/fee/stats", getFeeStats);
router.delete("/fee/:id", deleteFeeStructure);
export default router;
//# sourceMappingURL=data.route.js.map