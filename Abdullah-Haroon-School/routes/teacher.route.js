import express from "express";
import { createTeacherHandler, batchCreateTeachersHandler, getTeachersHandler, getTeacherByIdHandler, updateTeacherHandler, toggleTeacherStatusHandler, deleteTeacherHandler, getTeacherStatsHandler, } from "../controllers/teacher.controller.js";
const router = express.Router();
router.post("/batch", batchCreateTeachersHandler);
router.post("/", createTeacherHandler);
router.get("/", getTeachersHandler);
router.get("/stats", getTeacherStatsHandler);
router.get("/:id", getTeacherByIdHandler);
router.put("/:id", updateTeacherHandler);
router.patch("/:id/status", toggleTeacherStatusHandler);
router.delete("/:id", deleteTeacherHandler);
export default router;
//# sourceMappingURL=teacher.route.js.map