import { markDailyAttendance, fetchAttendanceByDate, fetchMonthlyAttendanceSummary, } from "../services/attendance.service.js";
export const markAttendanceHandler = async (req, res) => {
    try {
        const { date, entries, marked_by } = req.body;
        const result = await markDailyAttendance(date, entries, marked_by || "Miss Hina (USR-102)");
        if (!result.success) {
            return res.status(400).json(result);
        }
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error marking attendance:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to mark attendance" });
    }
};
export const getDailyAttendanceHandler = async (req, res) => {
    try {
        const date = req.query.date ? String(req.query.date) : new Date().toISOString().split("T")[0];
        const result = await fetchAttendanceByDate(date);
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error fetching daily attendance:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to fetch attendance" });
    }
};
export const getMonthlyAttendanceSummaryHandler = async (req, res) => {
    try {
        const month = req.query.month ? String(req.query.month) : new Date().toISOString().substring(0, 7);
        const teacher_id = req.query.teacher_id ? String(req.query.teacher_id) : undefined;
        const result = await fetchMonthlyAttendanceSummary(month, teacher_id);
        return res.status(200).json(result);
    }
    catch (error) {
        console.error("Error fetching monthly attendance summary:", error);
        return res.status(500).json({ success: false, message: error.message || "Failed to fetch attendance summary" });
    }
};
//# sourceMappingURL=attendance.controller.js.map