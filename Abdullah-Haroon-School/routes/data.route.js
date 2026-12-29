import express from "express";
import { uploadData, getStudents, getStudentStats, deleteStudent, updateStudent, batchDeleteStudentsHandler, toggleStudentStatusHandler, getStudentLedgerHandler, } from "../controllers/data.controller.js";
import { uploadFeeData, getFeeStructures, getFeeStats, deleteFeeStructure } from "../controllers/fee.controller.js";
import { requireRole } from "../middleware/security.middleware.js";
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
// Toggle student status (Active vs. Left lifecycle)
router.patch("/students/:id/status", toggleStudentStatusHandler);
router.post("/students/:id/status", toggleStudentStatusHandler);
// Individual Student Fee Ledger (Admin, Cashier, and bound Student ONLY — strictly blocked for Teacher & Staff)
router.get("/students/:id/ledger", requireRole("admin", "cashier", "student"), getStudentLedgerHandler);
// Delete student record
router.delete("/students/:id", deleteStudent);
router.delete("/:id", deleteStudent);
// Legacy fee endpoints under /api/data — strictly match /api/fee separation of duties
router.post("/fee/upload", requireRole("admin"), uploadFeeData);
router.get("/fee/list", requireRole("admin", "cashier"), getFeeStructures);
router.get("/fee/stats", requireRole("admin", "cashier"), getFeeStats);
router.delete("/fee/:id", requireRole("admin"), deleteFeeStructure);
export default router;
//# sourceMappingURL=data.route.js.map