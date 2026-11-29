import { createTeacher, batchCreateTeachers, fetchTeachers, getTeacherById, updateTeacher, deleteTeacher, toggleTeacherStatus, computeTeacherStats, } from "../services/teacher.service.js";
export const createTeacherHandler = async (req, res) => {
    try {
        const result = await createTeacher(req.body, req.body.operator || "Miss Hina");
        if (!result.success) {
            return res.status(400).json(result);
        }
        return res.status(201).json(result);
    }
    catch (error) {
        console.error("Error creating teacher:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to create teacher" });
    }
};
export const batchCreateTeachersHandler = async (req, res) => {
    try {
        const items = Array.isArray(req.body) ? req.body : req.body.teachers || req.body.items || [];
        const operator = req.body.operator || "Miss Hina";
        const result = await batchCreateTeachers(items, operator);
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in batch teacher upload:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to batch upload teachers" });
    }
};
export const getTeachersHandler = async (req, res) => {
    try {
        const { page, limit, q, status, designation } = req.query;
        const result = await fetchTeachers({
            page: page ? Number(page) : 1,
            limit: limit ? Number(limit) : 10,
            q: q ? String(q) : undefined,
            status: status ? String(status) : undefined,
            designation: designation ? String(designation) : undefined,
        });
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error fetching teachers:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to fetch teachers" });
    }
};
export const getTeacherByIdHandler = async (req, res) => {
    try {
        const id = req.params.id;
        const result = await getTeacherById(id);
        if (!result.success) {
            return res.status(404).json(result);
        }
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error fetching teacher by id:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to fetch teacher" });
    }
};
export const updateTeacherHandler = async (req, res) => {
    try {
        const id = req.params.id;
        const result = await updateTeacher(id, req.body, req.body.operator || "Miss Hina");
        if (!result.success) {
            return res.status(404).json(result);
        }
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error updating teacher:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to update teacher" });
    }
};
export const toggleTeacherStatusHandler = async (req, res) => {
    try {
        const id = req.params.id;
        const { status, operator } = req.body;
        const result = await toggleTeacherStatus(id, status, operator || "Miss Hina");
        if (!result.success) {
            return res.status(404).json(result);
        }
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error toggling teacher status:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to toggle teacher status" });
    }
};
export const deleteTeacherHandler = async (req, res) => {
    try {
        const id = req.params.id;
        const operator = req.query.operator ? String(req.query.operator) : "Miss Hina";
        const result = await deleteTeacher(id, operator);
        if (!result.success) {
            return res.status(404).json(result);
        }
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error deleting teacher:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to delete teacher" });
    }
};
export const getTeacherStatsHandler = async (_req, res) => {
    try {
        const stats = await computeTeacherStats();
        return res.status(200).json({ success: true, stats });
    }
    catch (error) {
        console.error("Error computing teacher stats:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to compute teacher stats" });
    }
};
//# sourceMappingURL=teacher.controller.js.map