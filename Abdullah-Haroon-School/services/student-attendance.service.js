import { StudentAttendance } from "../models/student-attendance.model.js";
import { Student } from "../models/student.model.js";
import { recordAuditEvent } from "./audit.service.js";
import { escapeRegex } from "../utils/parsers.js";
/**
 * Fetch daily attendance sheet for a specific class on a date
 */
export const fetchClassStudentAttendance = async (className, date) => {
    if (!date) {
        date = new Date().toISOString().split("T")[0];
    }
    const studentQuery = {
        status: { $regex: /^active$/i },
    };
    if (className && className.trim() && className.toLowerCase() !== "all") {
        studentQuery.class_name = { $regex: new RegExp(`^${escapeRegex(className.trim())}$`, "i") };
    }
    const [activeStudents, attendanceRecords] = await Promise.all([
        Student.find(studentQuery).sort({ gr_number: 1 }).lean(),
        StudentAttendance.find({
            date,
            ...(className && className.toLowerCase() !== "all"
                ? { class_name: { $regex: new RegExp(`^${escapeRegex(className.trim())}$`, "i") } }
                : {}),
        }).lean(),
    ]);
    const recordMap = new Map();
    for (const r of attendanceRecords) {
        recordMap.set(r.gr_number, r);
    }
    const sheet = activeStudents.map((st) => {
        const rec = recordMap.get(st.gr_number);
        return {
            gr_number: st.gr_number,
            student_name: st.student_name,
            father_name: st.father_name,
            class_name: st.class_name,
            section: st.section || "",
            student_type: st.student_type || "Regular",
            date,
            status: rec?.status || "Present",
            is_marked: Boolean(rec),
            remarks: rec?.remarks || "",
            marked_by: rec?.marked_by || "",
        };
    });
    const summary = {
        totalStudents: activeStudents.length,
        markedCount: attendanceRecords.length,
        unmarkedCount: Math.max(0, activeStudents.length - attendanceRecords.length),
        presentCount: attendanceRecords.filter((r) => r.status === "Present").length,
        absentCount: attendanceRecords.filter((r) => r.status === "Absent").length,
        leaveCount: attendanceRecords.filter((r) => r.status === "Leave").length,
        lateCount: attendanceRecords.filter((r) => r.status === "Late").length,
    };
    return {
        success: true,
        date,
        class_name: className,
        sheet,
        summary,
    };
};
/**
 * Mark daily student attendance for a class
 */
export const markClassStudentAttendance = async (date, className, entries, marked_by = "Miss Hina") => {
    if (!date || !date.match(/^\d{4}-\d{2}-\d{2}$/)) {
        return {
            success: false,
            message: "Valid date in YYYY-MM-DD format is required.",
        };
    }
    if (!Array.isArray(entries) || entries.length === 0) {
        return {
            success: false,
            message: "No student attendance entries provided.",
        };
    }
    const savedRecords = [];
    for (const entry of entries) {
        if (!entry.gr_number)
            continue;
        let studentName = entry.student_name;
        let studentClass = entry.class_name || className;
        let section = entry.section;
        if (!studentName || !studentClass) {
            const student = await Student.findOne({ gr_number: entry.gr_number.trim() }).lean();
            if (student) {
                studentName = student.student_name;
                studentClass = student.class_name;
                section = student.section;
            }
        }
        const updated = await StudentAttendance.findOneAndUpdate({ date, gr_number: entry.gr_number.trim() }, {
            $set: {
                student_name: studentName || "Unknown Student",
                class_name: studentClass || className,
                section: section || "",
                status: entry.status || "Present",
                remarks: entry.remarks || "",
                marked_by,
            },
        }, { upsert: true, new: true, setDefaultsOnInsert: true });
        if (updated) {
            savedRecords.push(updated);
        }
    }
    // Record audit log
    if (savedRecords.length > 0) {
        recordAuditEvent({
            action: "STUDENT_ATTENDANCE_MARKED",
            action_category: "Attendance",
            entity_type: "StudentAttendance",
            entity_id: `STD-ATT-${date}-${className}`,
            class_name: className,
            operator_name: marked_by,
            operator_id: "USR-102",
            description: `Daily student roll call for "${className}": ${savedRecords.length} student(s) recorded for date ${date}.`,
            severity: "Success",
            details: {
                date,
                class_name: className,
                totalMarked: savedRecords.length,
                presentCount: savedRecords.filter((r) => r.status === "Present").length,
                absentCount: savedRecords.filter((r) => r.status === "Absent").length,
            },
        }).catch(() => { });
    }
    return {
        success: true,
        message: `Attendance for ${savedRecords.length} student(s) recorded for ${date}.`,
        date,
        class_name: className,
        count: savedRecords.length,
        data: savedRecords,
    };
};
/**
 * Bulk upload student attendance via Excel import
 */
export const batchUploadStudentAttendance = async (items, marked_by = "Miss Hina") => {
    if (!Array.isArray(items) || items.length === 0) {
        return {
            success: false,
            message: "No student attendance items provided for upload.",
            count: 0,
        };
    }
    let successCount = 0;
    let skippedCount = 0;
    const errors = [];
    for (const item of items) {
        if (!item.gr_number || !item.date) {
            skippedCount++;
            errors.push({ gr_number: item.gr_number, date: item.date, error: "Missing GR number or date." });
            continue;
        }
        const cleanDate = item.date.trim();
        const cleanGr = item.gr_number.trim();
        // Normalize status
        let cleanStatus = "Present";
        const rawStatus = (item.status || "").toLowerCase();
        if (rawStatus.includes("absent") || rawStatus === "a")
            cleanStatus = "Absent";
        else if (rawStatus.includes("leave") || rawStatus === "l")
            cleanStatus = "Leave";
        else if (rawStatus.includes("late"))
            cleanStatus = "Late";
        let studentName = item.student_name;
        let className = item.class_name;
        let section = item.section;
        if (!studentName || !className) {
            const student = await Student.findOne({ gr_number: cleanGr }).lean();
            if (student) {
                studentName = student.student_name;
                className = student.class_name;
                section = student.section;
            }
        }
        try {
            await StudentAttendance.findOneAndUpdate({ date: cleanDate, gr_number: cleanGr }, {
                $set: {
                    student_name: studentName || "Unknown",
                    class_name: className || "General",
                    section: section || "",
                    status: cleanStatus,
                    remarks: item.remarks || "",
                    marked_by,
                },
            }, { upsert: true, new: true, setDefaultsOnInsert: true });
            successCount++;
        }
        catch (err) {
            skippedCount++;
            errors.push({ gr_number: cleanGr, date: cleanDate, error: err.message || "Failed to save" });
        }
    }
    // Record audit log
    if (successCount > 0) {
        recordAuditEvent({
            action: "STUDENT_ATTENDANCE_EXCEL_UPLOAD",
            action_category: "Administrative",
            entity_type: "StudentAttendance",
            entity_id: `EXCEL-ATT-${Date.now()}`,
            operator_name: marked_by,
            operator_id: "USR-102",
            description: `Excel batch upload: ${successCount} student attendance record(s) imported.`,
            severity: "Success",
            details: { total: items.length, successCount, skippedCount },
        }).catch(() => { });
    }
    return {
        success: true,
        message: `Successfully processed ${successCount} student attendance records from Excel. (${skippedCount} skipped/errors).`,
        total: items.length,
        successCount,
        skippedCount,
        errors,
    };
};
/**
 * Fetch monthly attendance summary for students (class-wise or student-wise)
 */
export const fetchStudentMonthlySummary = async (month, className, grNumber) => {
    if (!month || !month.match(/^\d{4}-\d{2}$/)) {
        month = new Date().toISOString().substring(0, 7);
    }
    const query = {
        date: { $regex: new RegExp(`^${month}`) },
    };
    if (className && className.trim() && className.toLowerCase() !== "all") {
        query.class_name = { $regex: new RegExp(`^${escapeRegex(className.trim())}$`, "i") };
    }
    if (grNumber && grNumber.trim()) {
        query.gr_number = grNumber.trim();
    }
    const records = await StudentAttendance.find(query).sort({ gr_number: 1, date: 1 }).lean();
    const studentMap = new Map();
    for (const r of records) {
        if (!studentMap.has(r.gr_number)) {
            studentMap.set(r.gr_number, {
                gr_number: r.gr_number,
                student_name: r.student_name,
                class_name: r.class_name,
                section: r.section || "",
                totalDaysMarked: 0,
                present: 0,
                absent: 0,
                leave: 0,
                late: 0,
            });
        }
        const item = studentMap.get(r.gr_number);
        item.totalDaysMarked += 1;
        if (r.status === "Present")
            item.present += 1;
        else if (r.status === "Absent")
            item.absent += 1;
        else if (r.status === "Leave")
            item.leave += 1;
        else if (r.status === "Late")
            item.late += 1;
    }
    return {
        success: true,
        month,
        class_name: className || "All Classes",
        totalRecords: records.length,
        studentsSummary: Array.from(studentMap.values()),
    };
};
//# sourceMappingURL=student-attendance.service.js.map