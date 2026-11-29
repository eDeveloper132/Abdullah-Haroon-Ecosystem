import { Attendance } from "../models/attendance.model.js";
import { Teacher } from "../models/teacher.model.js";
import { recordAuditEvent } from "./audit.service.js";
/**
 * Batch mark or update daily attendance for a specific date
 */
export const markDailyAttendance = async (date, entries, marked_by = "Miss Hina (USR-102)") => {
    if (!date || !date.match(/^\d{4}-\d{2}-\d{2}$/)) {
        return {
            success: false,
            message: "A valid date in format YYYY-MM-DD is required.",
        };
    }
    if (!Array.isArray(entries) || entries.length === 0) {
        return {
            success: false,
            message: "No attendance entries provided.",
        };
    }
    const results = [];
    for (const entry of entries) {
        if (!entry.teacher_id)
            continue;
        // Fetch teacher name if not passed
        let teacher_name = entry.teacher_name;
        let designation = entry.designation;
        if (!teacher_name) {
            const teacher = await Teacher.findOne({ teacher_id: entry.teacher_id }).lean();
            if (teacher) {
                teacher_name = teacher.name;
                designation = teacher.designation;
            }
        }
        const updated = await Attendance.findOneAndUpdate({ date, teacher_id: entry.teacher_id }, {
            $set: {
                teacher_name: teacher_name || "Unknown Teacher",
                designation: designation || "Teacher",
                status: entry.status || "Present",
                check_in_time: entry.check_in_time || "",
                check_out_time: entry.check_out_time || "",
                remarks: entry.remarks || "",
                marked_by,
            },
        }, { upsert: true, new: true, setDefaultsOnInsert: true });
        if (updated) {
            results.push(updated);
        }
    }
    // Record audit log
    if (results.length > 0) {
        recordAuditEvent({
            action: "TEACHER_ATTENDANCE_MARKED",
            action_category: "Attendance",
            entity_type: "Attendance",
            entity_id: `TCH-ATT-${date}`,
            operator_name: marked_by,
            operator_id: "USR-102",
            description: `Daily faculty roll call: ${results.length} teacher(s) recorded for date ${date}.`,
            severity: "Success",
            details: {
                date,
                totalMarked: results.length,
                presentCount: results.filter((r) => r.status === "Present").length,
                absentCount: results.filter((r) => r.status === "Absent").length,
            },
        }).catch(() => { });
    }
    return {
        success: true,
        message: `Attendance for ${results.length} teacher(s) successfully recorded for ${date}.`,
        date,
        count: results.length,
        data: results,
    };
};
/**
 * Bulk upload teacher attendance records via Excel import
 */
export const batchUploadAttendance = async (entries, marked_by = "Miss Hina (USR-102)") => {
    if (!Array.isArray(entries) || entries.length === 0) {
        return {
            success: false,
            message: "No teacher attendance records provided for upload.",
            count: 0,
        };
    }
    let successCount = 0;
    let skippedCount = 0;
    const errors = [];
    for (const entry of entries) {
        if (!entry.teacher_id || !entry.date) {
            skippedCount++;
            errors.push({ teacher_id: entry.teacher_id, date: entry.date, error: "Missing teacher_id or date." });
            continue;
        }
        const cleanDate = entry.date.trim();
        const cleanId = entry.teacher_id.trim();
        // Normalize status
        let cleanStatus = "Present";
        const rawStatus = (entry.status || "").toLowerCase();
        if (rawStatus.includes("absent") || rawStatus === "a")
            cleanStatus = "Absent";
        else if (rawStatus.includes("late"))
            cleanStatus = "Late";
        else if (rawStatus.includes("leave") || rawStatus === "l")
            cleanStatus = "Leave";
        else if (rawStatus.includes("half"))
            cleanStatus = "Half-Day";
        let teacher_name = entry.teacher_name;
        let designation = entry.designation;
        if (!teacher_name) {
            const teacher = await Teacher.findOne({ teacher_id: cleanId }).lean();
            if (teacher) {
                teacher_name = teacher.name;
                designation = teacher.designation;
            }
        }
        try {
            await Attendance.findOneAndUpdate({ date: cleanDate, teacher_id: cleanId }, {
                $set: {
                    teacher_name: teacher_name || "Unknown Teacher",
                    designation: designation || "Teacher",
                    status: cleanStatus,
                    check_in_time: entry.check_in_time || "07:45 AM",
                    check_out_time: entry.check_out_time || "01:30 PM",
                    remarks: entry.remarks || "",
                    marked_by,
                },
            }, { upsert: true, new: true, setDefaultsOnInsert: true });
            successCount++;
        }
        catch (err) {
            skippedCount++;
            errors.push({ teacher_id: cleanId, date: cleanDate, error: err.message || "Failed to save attendance" });
        }
    }
    // Audit event
    if (successCount > 0) {
        recordAuditEvent({
            action: "TEACHER_ATTENDANCE_EXCEL_UPLOAD",
            action_category: "Administrative",
            entity_type: "Attendance",
            entity_id: `ATT-EXCEL-${Date.now()}`,
            operator_name: marked_by,
            operator_id: "USR-102",
            description: `Excel batch upload: ${successCount} teacher attendance records imported.`,
            severity: "Success",
            details: { total: entries.length, successCount, skippedCount },
        }).catch(() => { });
    }
    return {
        success: true,
        message: `Successfully processed ${successCount} teacher attendance records from Excel. (${skippedCount} skipped/errors).`,
        total: entries.length,
        successCount,
        skippedCount,
        errors,
    };
};
/**
 * Fetch daily attendance sheet for a specific date
 * Returns all active teachers merged with their attendance status
 */
export const fetchAttendanceByDate = async (date) => {
    if (!date) {
        date = new Date().toISOString().split("T")[0];
    }
    const [activeTeachers, attendanceRecords] = await Promise.all([
        Teacher.find({ status: "Active" }).sort({ teacher_id: 1 }).lean(),
        Attendance.find({ date }).lean(),
    ]);
    const attendanceMap = new Map();
    for (const record of attendanceRecords) {
        attendanceMap.set(record.teacher_id, record);
    }
    const mergedSheet = activeTeachers.map((teacher) => {
        const record = attendanceMap.get(teacher.teacher_id);
        return {
            teacher_id: teacher.teacher_id,
            name: teacher.name,
            designation: teacher.designation,
            subject_specialization: teacher.subject_specialization || "",
            assigned_classes: teacher.assigned_classes || [],
            date,
            status: record ? record.status : "Present", // default to Present if unmarked
            is_marked: Boolean(record),
            check_in_time: record?.check_in_time || "07:45 AM",
            check_out_time: record?.check_out_time || "01:30 PM",
            remarks: record?.remarks || "",
            marked_by: record?.marked_by || "",
            record_id: record?._id || null,
        };
    });
    const summary = {
        totalActiveTeachers: activeTeachers.length,
        markedCount: attendanceRecords.length,
        unmarkedCount: Math.max(0, activeTeachers.length - attendanceRecords.length),
        presentCount: attendanceRecords.filter((r) => r.status === "Present").length,
        absentCount: attendanceRecords.filter((r) => r.status === "Absent").length,
        lateCount: attendanceRecords.filter((r) => r.status === "Late").length,
        leaveCount: attendanceRecords.filter((r) => r.status === "Leave").length,
        halfDayCount: attendanceRecords.filter((r) => r.status === "Half-Day").length,
    };
    return {
        success: true,
        date,
        sheet: mergedSheet,
        summary,
    };
};
/**
 * Fetch monthly attendance summary for teacher(s) for a given month YYYY-MM
 */
export const fetchMonthlyAttendanceSummary = async (month, teacher_id) => {
    if (!month || !month.match(/^\d{4}-\d{2}$/)) {
        month = new Date().toISOString().substring(0, 7);
    }
    const query = {
        date: { $regex: new RegExp(`^${month}`) },
    };
    if (teacher_id && teacher_id.trim()) {
        query.teacher_id = teacher_id.trim();
    }
    const records = await Attendance.find(query).sort({ date: 1 }).lean();
    // Aggregate by teacher
    const teacherStatsMap = new Map();
    for (const r of records) {
        if (!teacherStatsMap.has(r.teacher_id)) {
            teacherStatsMap.set(r.teacher_id, {
                teacher_id: r.teacher_id,
                teacher_name: r.teacher_name,
                designation: r.designation,
                totalDaysMarked: 0,
                present: 0,
                absent: 0,
                late: 0,
                leave: 0,
                halfDay: 0,
            });
        }
        const item = teacherStatsMap.get(r.teacher_id);
        item.totalDaysMarked += 1;
        if (r.status === "Present")
            item.present += 1;
        else if (r.status === "Absent")
            item.absent += 1;
        else if (r.status === "Late")
            item.late += 1;
        else if (r.status === "Leave")
            item.leave += 1;
        else if (r.status === "Half-Day")
            item.halfDay += 1;
    }
    return {
        success: true,
        month,
        totalRecords: records.length,
        teachersSummary: Array.from(teacherStatsMap.values()),
    };
};
//# sourceMappingURL=attendance.service.js.map