import { fetchClassStudentAttendance, markClassStudentAttendance, batchUploadStudentAttendance, fetchStudentMonthlySummary, } from "../services/student-attendance.service.js";
export const getClassStudentAttendanceHandler = async (req, res) => {
    try {
        const className = String(req.query.class_name || req.query.className || "All");
        const date = req.query.date ? String(req.query.date) : new Date().toISOString().split("T")[0];
        const result = await fetchClassStudentAttendance(className, date);
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error fetching class student attendance:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to fetch student attendance" });
    }
};
export const markClassStudentAttendanceHandler = async (req, res) => {
    try {
        const { date, class_name, className, entries, marked_by } = req.body;
        const targetClass = class_name || className || "General";
        const result = await markClassStudentAttendance(date, targetClass, entries, marked_by || "Miss Hina");
        if (!result.success) {
            return res.status(400).json(result);
        }
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error marking student attendance:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to mark student attendance" });
    }
};
export const batchUploadStudentAttendanceHandler = async (req, res) => {
    try {
        const items = Array.isArray(req.body) ? req.body : req.body.items || req.body.entries || [];
        const marked_by = req.body.marked_by || "Miss Hina";
        const result = await batchUploadStudentAttendance(items, marked_by);
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error in batch student attendance upload:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to batch upload student attendance" });
    }
};
export const getStudentMonthlySummaryHandler = async (req, res) => {
    try {
        const month = req.query.month ? String(req.query.month) : new Date().toISOString().substring(0, 7);
        // Server-enforced student isolation: ignore query params and scope strictly to bound gr_number
        if (req.operator?.role === "student") {
            const boundGr = (req.operator.gr_number || "").trim();
            if (!boundGr) {
                return res.status(403).json({
                    success: false,
                    message: "Your student account is not yet linked to a GR Number. Contact the school administrator.",
                });
            }
            const result = await fetchStudentMonthlySummary(month, undefined, boundGr);
            return res.status(200).json(result);
        }
        const className = req.query.class_name || req.query.className ? String(req.query.class_name || req.query.className) : undefined;
        const grNumber = req.query.gr_number || req.query.grNumber ? String(req.query.gr_number || req.query.grNumber) : undefined;
        const result = await fetchStudentMonthlySummary(month, className, grNumber);
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error fetching student monthly summary:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to fetch student monthly summary" });
    }
};
//# sourceMappingURL=student-attendance.controller.js.map