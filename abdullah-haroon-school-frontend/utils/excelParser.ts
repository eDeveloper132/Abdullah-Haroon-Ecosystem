import * as XLSX from "xlsx";
import type { ParsedStudentRow } from "../types/student";
import type { ParsedFeeRow } from "../types/fee";
import type { ParsedTeacherRow } from "../types/teacher";
import type {
  ParsedTeacherAttendanceRow,
  ParsedStudentAttendanceRow,
  AttendanceStatus,
  StudentAttendanceStatus,
} from "../types/attendance";
import { formatDateValue, parseBooleanValue, parseNumberValue } from "./formatters";

/**
 * Normalize column headers so variations (e.g. "gr_number", "GR NO", "gr") match cleanly
 */
export const normalizeKey = (key: string): string => {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "");
};

/**
 * Map raw row to student properties
 */
export const mapStudentRow = (rawRow: Record<string, any>) => {
  const normalized: Record<string, any> = {};
  for (const [k, v] of Object.entries(rawRow)) {
    const clean = normalizeKey(k);
    if (["grnumber", "grno", "gr", "admissionno", "studentgr", "rollno"].includes(clean)) {
      normalized.gr_number = v;
    } else if (["studentname", "name", "fullname", "student"].includes(clean)) {
      normalized.student_name = v;
    } else if (["fathername", "father", "fathersname", "guardian", "guardianname"].includes(clean)) {
      normalized.father_name = v;
    } else if (["classname", "class", "grade", "standard"].includes(clean)) {
      normalized.class_name = v;
    } else if (["monthlyfee", "fee", "tuitionfee", "monthlytuitionfee", "agreedfee"].includes(clean)) {
      normalized.monthly_fee = v;
    } else if (["section", "sec"].includes(clean)) {
      normalized.section = v;
    } else if (["studenttype", "type", "category"].includes(clean)) {
      normalized.student_type = v;
    } else if (["feeexempt", "exempt", "feeexemption", "freeship"].includes(clean)) {
      normalized.fee_exempt = v;
    } else if (["status", "studentstatus"].includes(clean)) {
      normalized.status = v;
    } else if (["admissiondate", "dateofadmission", "admission", "doa", "date"].includes(clean)) {
      normalized.admission_date = v;
    } else {
      if (k === "gr_number") normalized.gr_number = v;
      if (k === "student_name") normalized.student_name = v;
      if (k === "father_name") normalized.father_name = v;
      if (k === "class_name") normalized.class_name = v;
      if (k === "monthly_fee") normalized.monthly_fee = v;
      if (k === "section") normalized.section = v;
      if (k === "student_type") normalized.student_type = v;
      if (k === "fee_exempt") normalized.fee_exempt = v;
      if (k === "status") normalized.status = v;
      if (k === "admission_date") normalized.admission_date = v;
    }
  }
  return normalized;
};

/**
 * Parse student worksheet into strongly-typed rows
 */
export const parseStudentWorksheet = (worksheet: XLSX.WorkSheet): ParsedStudentRow[] => {
  const rawData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: "" });
  const seenGrs = new Set<string>();

  return rawData.map((raw, idx) => {
    const mapped = mapStudentRow(raw);
    const gr_number = mapped.gr_number !== undefined ? String(mapped.gr_number).trim().toUpperCase() : "";
    const student_name = mapped.student_name ? String(mapped.student_name).trim() : "";
    const father_name = mapped.father_name ? String(mapped.father_name).trim() : "";
    const class_name = mapped.class_name ? String(mapped.class_name).trim() : "";
    const section = mapped.section ? String(mapped.section).trim() : "";
    const rawType = mapped.student_type ? String(mapped.student_type).trim().toLowerCase() : "regular";
    const isOrphanage = ["orphanage", "orphan", "ashiana", "dar-ul-kafala", "darulkafala"].includes(rawType);
    const status = mapped.status ? (String(mapped.status).trim().toLowerCase() === "left" ? "Left" : "Active") : "Active";
    // Enforce No Discounts Policy: only Orphanage students are fee_exempt
    const fee_exempt = isOrphanage;
    const rawFee = isOrphanage ? 0 : parseNumberValue(mapped.monthly_fee, 0);
    const monthly_fee = isOrphanage ? 0 : Math.max(0, rawFee);
    const admission_date = formatDateValue(mapped.admission_date);

    const errors: string[] = [];
    if (!gr_number) {
      errors.push("GR # missing");
    } else if (seenGrs.has(gr_number)) {
      errors.push(`Duplicate GR # (${gr_number}) in file`);
    } else {
      seenGrs.add(gr_number);
    }
    if (!student_name) errors.push("Name missing");
    if (!father_name) errors.push("Father name missing");
    if (!class_name) errors.push("Class missing");
    if (!isOrphanage && rawFee < 0) errors.push("Negative monthly fee");

    return {
      id: `row-${idx + 1}-${Date.now()}`,
      gr_number,
      student_name,
      father_name,
      class_name,
      section,
      student_type: isOrphanage ? "Orphanage" : "Regular",
      monthly_fee,
      fee_exempt,
      status,
      admission_date,
      isValid: errors.length === 0,
      errors,
      uploadStatus: "idle",
    };
  });
};

/**
 * Map raw row to fee properties
 */
export const mapFeeRow = (rawRow: Record<string, any>) => {
  const normalized: Record<string, any> = {};
  for (const [k, v] of Object.entries(rawRow)) {
    const clean = normalizeKey(k);
    if (["classname", "class", "grade", "standard"].includes(clean)) {
      normalized.class_name = v;
    } else if (["monthlytuitionfee", "monthlyfee", "tuitionfee", "tuition", "fee"].includes(clean)) {
      normalized.monthly_tuition_fee = v;
    } else if (["admissionfee", "admission", "regfee", "registrationfee"].includes(clean)) {
      normalized.admission_fee = v;
    } else if (["duedayofmonth", "duedate", "dueday", "due"].includes(clean)) {
      normalized.due_day_of_month = v;
    } else if (["latefeeamount", "latefee", "fine", "latefine"].includes(clean)) {
      normalized.late_fee_amount = v;
    } else if (["studenttype", "type", "category"].includes(clean)) {
      normalized.student_type = v;
    } else if (["feeexempt", "exempt", "feeexemption"].includes(clean)) {
      normalized.fee_exempt = v;
    } else if (["status", "feestatus"].includes(clean)) {
      normalized.status = v;
    } else if (["admissiondate", "date"].includes(clean)) {
      normalized.admission_date = v;
    } else {
      if (k === "class_name") normalized.class_name = v;
      if (k === "monthly_tuition_fee") normalized.monthly_tuition_fee = v;
      if (k === "admission_fee") normalized.admission_fee = v;
      if (k === "due_day_of_month") normalized.due_day_of_month = v;
      if (k === "late_fee_amount") normalized.late_fee_amount = v;
      if (k === "student_type") normalized.student_type = v;
      if (k === "fee_exempt") normalized.fee_exempt = v;
      if (k === "status") normalized.status = v;
      if (k === "admission_date") normalized.admission_date = v;
    }
  }
  return normalized;
};

/**
 * Parse fee worksheet into strongly-typed rows
 */
export const parseFeeWorksheet = (worksheet: XLSX.WorkSheet): ParsedFeeRow[] => {
  const rawData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: "" });

  return rawData.map((raw, idx) => {
    const mapped = mapFeeRow(raw);
    const class_name = mapped.class_name ? String(mapped.class_name).trim() : "";
    const monthly_tuition_fee = parseNumberValue(mapped.monthly_tuition_fee, 0);
    const admission_fee = parseNumberValue(mapped.admission_fee, 0);
    const due_day_of_month = Math.min(31, Math.max(1, parseNumberValue(mapped.due_day_of_month, 10)));
    const late_fee_amount = parseNumberValue(mapped.late_fee_amount, 0);
    const student_type = mapped.student_type ? String(mapped.student_type).trim() : "regular";
    const status = mapped.status ? String(mapped.status).trim() : "active";
    const fee_exempt = parseBooleanValue(mapped.fee_exempt);
    const admission_date = formatDateValue(mapped.admission_date);

    const errors: string[] = [];
    if (!class_name) errors.push("Class name is missing");

    return {
      id: `fee-row-${idx + 1}-${Date.now()}`,
      class_name,
      monthly_tuition_fee,
      admission_fee,
      due_day_of_month,
      late_fee_amount,
      student_type: student_type || "regular",
      fee_exempt,
      status: status || "active",
      admission_date,
      isValid: errors.length === 0,
      errors,
      uploadStatus: "idle",
    };
  });
};

/**
 * Download sample template for students
 */
export const downloadStudentTemplate = () => {
  const sampleData = [
    {
      gr_number: "1001",
      student_name: "Muhammad Ali",
      father_name: "Tariq Mahmood",
      class_name: "Class 1",
      monthly_fee: 1400,
      student_type: "Regular",
      fee_exempt: "no",
      status: "Active",
      admission_date: "2024-03-01",
    },
    {
      gr_number: "1002",
      student_name: "Fatima Khan",
      father_name: "Imran Khan",
      class_name: "Class 1",
      monthly_fee: 0,
      student_type: "Orphanage",
      fee_exempt: "yes",
      status: "Active",
      admission_date: "2024-03-10",
    },
    {
      gr_number: "1003",
      student_name: "Bilal Hussain",
      father_name: "Hussain Shah",
      class_name: "Class 2",
      monthly_fee: 1800,
      student_type: "Regular",
      fee_exempt: "no",
      status: "Active",
      admission_date: "2024-03-15",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  worksheet["!cols"] = [
    { wch: 12 },
    { wch: 20 },
    { wch: 20 },
    { wch: 14 },
    { wch: 14 },
    { wch: 14 },
    { wch: 12 },
    { wch: 12 },
    { wch: 16 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Students");
  XLSX.writeFile(workbook, "student_import_template.xlsx");
};

/**
 * Download sample template for fee structure
 */
export const downloadFeeTemplate = () => {
  const sampleData = [
    {
      class_name: "Montessori",
      monthly_tuition_fee: 1500,
      admission_fee: 5000,
      due_day_of_month: 10,
      student_type: "Regular",
      fee_exempt: "no",
      status: "Active",
      admission_date: "2024-01-01",
    },
    {
      class_name: "Nursery",
      monthly_tuition_fee: 1500,
      admission_fee: 5000,
      due_day_of_month: 10,
      student_type: "Regular",
      fee_exempt: "no",
      status: "Active",
      admission_date: "2024-01-01",
    },
    {
      class_name: "KG-1",
      monthly_tuition_fee: 1600,
      admission_fee: 5000,
      due_day_of_month: 10,
      student_type: "Regular",
      fee_exempt: "no",
      status: "Active",
      admission_date: "2024-01-01",
    },
    {
      class_name: "KG-2",
      monthly_tuition_fee: 1700,
      admission_fee: 5000,
      due_day_of_month: 10,
      student_type: "Regular",
      fee_exempt: "no",
      status: "Active",
      admission_date: "2024-01-01",
    },
    {
      class_name: "Class 1",
      monthly_tuition_fee: 1800,
      admission_fee: 6000,
      due_day_of_month: 10,
      student_type: "Regular",
      fee_exempt: "no",
      status: "Active",
      admission_date: "2024-01-01",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  worksheet["!cols"] = [
    { wch: 16 },
    { wch: 20 },
    { wch: 16 },
    { wch: 18 },
    { wch: 14 },
    { wch: 12 },
    { wch: 12 },
    { wch: 16 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Fee_Structure");
  XLSX.writeFile(workbook, "class_fee_structure_template.xlsx");
};

/**
 * ==========================================
 * TEACHER EXCEL PARSER & TEMPLATE
 * ==========================================
 */

export const mapTeacherRow = (rawRow: Record<string, any>) => {
  const normalized: Record<string, any> = {};
  for (const [k, v] of Object.entries(rawRow)) {
    const clean = normalizeKey(k);
    if (["teacherid", "id", "empid", "code", "tid"].includes(clean)) {
      normalized.teacher_id = v;
    } else if (["teachername", "name", "fullname", "teacher"].includes(clean)) {
      normalized.name = v;
    } else if (["fathername", "husbandname", "fatherorhusbandname", "guardian"].includes(clean)) {
      normalized.father_or_husband_name = v;
    } else if (["cnic", "cnicno", "nic"].includes(clean)) {
      normalized.cnic = v;
    } else if (["phone", "mobile", "contact", "cell"].includes(clean)) {
      normalized.phone = v;
    } else if (["email", "emailaddress"].includes(clean)) {
      normalized.email = v;
    } else if (["qualification", "degree", "education"].includes(clean)) {
      normalized.qualification = v;
    } else if (["designation", "post", "role", "title"].includes(clean)) {
      normalized.designation = v;
    } else if (["subject", "subjectspecialization", "specialization"].includes(clean)) {
      normalized.subject_specialization = v;
    } else if (["classes", "assignedclasses", "class"].includes(clean)) {
      normalized.assigned_classes = v;
    } else if (["joiningdate", "dateofjoining", "joining"].includes(clean)) {
      normalized.joining_date = v;
    } else if (["salary", "basesalary", "monthlysalary", "monthlybasesalary"].includes(clean)) {
      normalized.monthly_base_salary = v;
    } else if (["status", "teacherstatus"].includes(clean)) {
      normalized.status = v;
    } else if (["bank", "bankaccount", "bankaccountinfo", "account"].includes(clean)) {
      normalized.bank_account_info = v;
    } else if (["address", "residence"].includes(clean)) {
      normalized.address = v;
    } else if (["notes", "remarks"].includes(clean)) {
      normalized.notes = v;
    } else {
      if (k === "teacher_id") normalized.teacher_id = v;
      if (k === "name") normalized.name = v;
      if (k === "father_or_husband_name") normalized.father_or_husband_name = v;
      if (k === "cnic") normalized.cnic = v;
      if (k === "phone") normalized.phone = v;
      if (k === "email") normalized.email = v;
      if (k === "qualification") normalized.qualification = v;
      if (k === "designation") normalized.designation = v;
      if (k === "subject_specialization") normalized.subject_specialization = v;
      if (k === "assigned_classes") normalized.assigned_classes = v;
      if (k === "joining_date") normalized.joining_date = v;
      if (k === "monthly_base_salary") normalized.monthly_base_salary = v;
      if (k === "status") normalized.status = v;
      if (k === "bank_account_info") normalized.bank_account_info = v;
      if (k === "address") normalized.address = v;
      if (k === "notes") normalized.notes = v;
    }
  }
  return normalized;
};

export const parseTeacherWorksheet = (worksheet: XLSX.WorkSheet): ParsedTeacherRow[] => {
  const rawData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: "" });

  return rawData.map((raw, idx) => {
    const mapped = mapTeacherRow(raw);
    const teacher_id = mapped.teacher_id ? String(mapped.teacher_id).trim() : undefined;
    const name = mapped.name ? String(mapped.name).trim() : "";
    const father_or_husband_name = mapped.father_or_husband_name ? String(mapped.father_or_husband_name).trim() : "";
    const cnic = mapped.cnic ? String(mapped.cnic).trim() : "";
    const phone = mapped.phone ? String(mapped.phone).trim() : "";
    const email = mapped.email ? String(mapped.email).trim() : "";
    const qualification = mapped.qualification ? String(mapped.qualification).trim() : "";
    const designation = mapped.designation ? String(mapped.designation).trim() : "Teacher";
    const subject_specialization = mapped.subject_specialization ? String(mapped.subject_specialization).trim() : "";
    
    let assigned_classes: string[] = [];
    if (typeof mapped.assigned_classes === "string" && mapped.assigned_classes.trim()) {
      assigned_classes = mapped.assigned_classes.split(",").map((c) => c.trim()).filter(Boolean);
    } else if (Array.isArray(mapped.assigned_classes)) {
      assigned_classes = mapped.assigned_classes;
    }

    const joining_date = formatDateValue(mapped.joining_date);
    const monthly_base_salary = parseNumberValue(mapped.monthly_base_salary, 0);
    const status = mapped.status && String(mapped.status).trim().toLowerCase() === "left" ? "Left" : "Active";
    const bank_account_info = mapped.bank_account_info ? String(mapped.bank_account_info).trim() : "Cash";
    const address = mapped.address ? String(mapped.address).trim() : "";
    const notes = mapped.notes ? String(mapped.notes).trim() : "";

    const errors: string[] = [];
    if (!name) errors.push("Teacher name missing");

    return {
      id: `tch-row-${idx + 1}-${Date.now()}`,
      teacher_id,
      name,
      father_or_husband_name,
      cnic,
      phone,
      email,
      qualification,
      designation,
      subject_specialization,
      assigned_classes,
      joining_date,
      monthly_base_salary,
      status,
      address,
      bank_account_info,
      notes,
      isValid: errors.length === 0,
      errors,
      uploadStatus: "idle",
    };
  });
};

export const downloadTeacherTemplate = () => {
  const sampleData = [
    {
      teacher_id: "TCH-001",
      name: "Mrs. Shazia Khan",
      father_or_husband_name: "Muhammad Khan",
      cnic: "42101-1234567-1",
      phone: "0300-1234567",
      email: "shazia.khan@example.com",
      qualification: "M.Sc Mathematics",
      designation: "Senior Teacher",
      subject_specialization: "Mathematics",
      assigned_classes: "Class 9, Class 10",
      joining_date: "2022-01-15",
      monthly_base_salary: 35000,
      status: "Active",
      bank_account_info: "HBL 1234567890",
      address: "Karachi, Pakistan",
      notes: "Class 10 Incharge",
    },
    {
      teacher_id: "TCH-002",
      name: "Mr. Farhan Qureshi",
      father_or_husband_name: "Abdul Qureshi",
      cnic: "42101-7654321-2",
      phone: "0333-9876543",
      email: "farhan.q@example.com",
      qualification: "M.A English",
      designation: "Subject Teacher",
      subject_specialization: "English Literature",
      assigned_classes: "Class 6, Class 7, Class 8",
      joining_date: "2023-04-01",
      monthly_base_salary: 28000,
      status: "Active",
      bank_account_info: "Cash",
      address: "Karachi, Pakistan",
      notes: "English Department",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  worksheet["!cols"] = [
    { wch: 12 },
    { wch: 20 },
    { wch: 22 },
    { wch: 18 },
    { wch: 14 },
    { wch: 22 },
    { wch: 18 },
    { wch: 16 },
    { wch: 20 },
    { wch: 22 },
    { wch: 14 },
    { wch: 18 },
    { wch: 10 },
    { wch: 18 },
    { wch: 22 },
    { wch: 20 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Teachers");
  XLSX.writeFile(workbook, "teacher_record_template.xlsx");
};

/**
 * ==========================================
 * TEACHER ATTENDANCE PARSER & TEMPLATE
 * ==========================================
 */

export const mapTeacherAttendanceRow = (rawRow: Record<string, any>) => {
  const normalized: Record<string, any> = {};
  for (const [k, v] of Object.entries(rawRow)) {
    const clean = normalizeKey(k);
    if (["date", "attendancedate", "day"].includes(clean)) {
      normalized.date = v;
    } else if (["teacherid", "empid", "id", "tid"].includes(clean)) {
      normalized.teacher_id = v;
    } else if (["teachername", "name", "fullname"].includes(clean)) {
      normalized.teacher_name = v;
    } else if (["designation", "role"].includes(clean)) {
      normalized.designation = v;
    } else if (["status", "attendancestatus"].includes(clean)) {
      normalized.status = v;
    } else if (["checkintime", "checkin", "timein", "in"].includes(clean)) {
      normalized.check_in_time = v;
    } else if (["checkouttime", "checkout", "timeout", "out"].includes(clean)) {
      normalized.check_out_time = v;
    } else if (["remarks", "remark", "notes"].includes(clean)) {
      normalized.remarks = v;
    } else {
      if (k === "date") normalized.date = v;
      if (k === "teacher_id") normalized.teacher_id = v;
      if (k === "teacher_name") normalized.teacher_name = v;
      if (k === "designation") normalized.designation = v;
      if (k === "status") normalized.status = v;
      if (k === "check_in_time") normalized.check_in_time = v;
      if (k === "check_out_time") normalized.check_out_time = v;
      if (k === "remarks") normalized.remarks = v;
    }
  }
  return normalized;
};

export const parseTeacherAttendanceWorksheet = (worksheet: XLSX.WorkSheet): ParsedTeacherAttendanceRow[] => {
  const rawData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: "" });

  return rawData.map((raw, idx) => {
    const mapped = mapTeacherAttendanceRow(raw);
    const date = formatDateValue(mapped.date) || new Date().toISOString().split("T")[0]!;
    const teacher_id = mapped.teacher_id ? String(mapped.teacher_id).trim() : "";
    const teacher_name = mapped.teacher_name ? String(mapped.teacher_name).trim() : "";
    const designation = mapped.designation ? String(mapped.designation).trim() : "";
    
    // Normalize status
    let status: AttendanceStatus = "Present";
    const rawSt = (mapped.status ? String(mapped.status) : "").trim().toLowerCase();
    if (rawSt.includes("absent") || rawSt === "a") status = "Absent";
    else if (rawSt.includes("late")) status = "Late";
    else if (rawSt.includes("leave") || rawSt === "l") status = "Leave";
    else if (rawSt.includes("half")) status = "Half-Day";

    const check_in_time = mapped.check_in_time ? String(mapped.check_in_time).trim() : "07:45 AM";
    const check_out_time = mapped.check_out_time ? String(mapped.check_out_time).trim() : "01:30 PM";
    const remarks = mapped.remarks ? String(mapped.remarks).trim() : "";

    const errors: string[] = [];
    if (!teacher_id) errors.push("Teacher ID missing");
    if (!date) errors.push("Date missing");

    return {
      id: `tch-att-${idx + 1}-${Date.now()}`,
      date,
      teacher_id,
      teacher_name,
      designation,
      status,
      check_in_time,
      check_out_time,
      remarks,
      isValid: errors.length === 0,
      errors,
    };
  });
};

export const downloadTeacherAttendanceTemplate = () => {
  const today = new Date().toISOString().split("T")[0]!;
  const sampleData = [
    {
      date: today,
      teacher_id: "TCH-001",
      teacher_name: "Mrs. Shazia Khan",
      designation: "Senior Teacher",
      status: "Present",
      check_in_time: "07:45 AM",
      check_out_time: "01:30 PM",
      remarks: "On time",
    },
    {
      date: today,
      teacher_id: "TCH-002",
      teacher_name: "Mr. Farhan Qureshi",
      designation: "Subject Teacher",
      status: "Late",
      check_in_time: "08:15 AM",
      check_out_time: "01:30 PM",
      remarks: "Traffic delay",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  worksheet["!cols"] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 22 },
    { wch: 18 },
    { wch: 12 },
    { wch: 14 },
    { wch: 14 },
    { wch: 20 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Teacher_Attendance");
  XLSX.writeFile(workbook, "teacher_attendance_template.xlsx");
};

/**
 * ==========================================
 * STUDENT ATTENDANCE PARSER & TEMPLATE
 * ==========================================
 */

export const mapStudentAttendanceRow = (rawRow: Record<string, any>) => {
  const normalized: Record<string, any> = {};
  for (const [k, v] of Object.entries(rawRow)) {
    const clean = normalizeKey(k);
    if (["date", "attendancedate", "day"].includes(clean)) {
      normalized.date = v;
    } else if (["grnumber", "grno", "gr", "admissionno", "rollno"].includes(clean)) {
      normalized.gr_number = v;
    } else if (["studentname", "name", "fullname"].includes(clean)) {
      normalized.student_name = v;
    } else if (["classname", "class", "grade"].includes(clean)) {
      normalized.class_name = v;
    } else if (["section", "sec"].includes(clean)) {
      normalized.section = v;
    } else if (["status", "attendancestatus"].includes(clean)) {
      normalized.status = v;
    } else if (["remarks", "remark", "notes"].includes(clean)) {
      normalized.remarks = v;
    } else {
      if (k === "date") normalized.date = v;
      if (k === "gr_number") normalized.gr_number = v;
      if (k === "student_name") normalized.student_name = v;
      if (k === "class_name") normalized.class_name = v;
      if (k === "section") normalized.section = v;
      if (k === "status") normalized.status = v;
      if (k === "remarks") normalized.remarks = v;
    }
  }
  return normalized;
};

export const parseStudentAttendanceWorksheet = (worksheet: XLSX.WorkSheet): ParsedStudentAttendanceRow[] => {
  const rawData = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: "" });

  return rawData.map((raw, idx) => {
    const mapped = mapStudentAttendanceRow(raw);
    const date = formatDateValue(mapped.date) || new Date().toISOString().split("T")[0]!;
    const gr_number = mapped.gr_number ? String(mapped.gr_number).trim() : "";
    const student_name = mapped.student_name ? String(mapped.student_name).trim() : "";
    const class_name = mapped.class_name ? String(mapped.class_name).trim() : "";
    const section = mapped.section ? String(mapped.section).trim() : "";

    // Normalize status
    let status: StudentAttendanceStatus = "Present";
    const rawSt = (mapped.status ? String(mapped.status) : "").trim().toLowerCase();
    if (rawSt.includes("absent") || rawSt === "a") status = "Absent";
    else if (rawSt.includes("leave") || rawSt === "l") status = "Leave";
    else if (rawSt.includes("late")) status = "Late";

    const remarks = mapped.remarks ? String(mapped.remarks).trim() : "";

    const errors: string[] = [];
    if (!gr_number) errors.push("GR # missing");
    if (!date) errors.push("Date missing");

    return {
      id: `std-att-${idx + 1}-${Date.now()}`,
      date,
      gr_number,
      student_name,
      class_name,
      section,
      status,
      remarks,
      isValid: errors.length === 0,
      errors,
    };
  });
};

export const downloadStudentAttendanceTemplate = () => {
  const today = new Date().toISOString().split("T")[0]!;
  const sampleData = [
    {
      date: today,
      class_name: "Class 1",
      section: "A",
      gr_number: "1001",
      student_name: "Muhammad Ali",
      status: "Present",
      remarks: "",
    },
    {
      date: today,
      class_name: "Class 1",
      section: "A",
      gr_number: "1002",
      student_name: "Fatima Khan",
      status: "Absent",
      remarks: "Informed by parent",
    },
    {
      date: today,
      class_name: "Class 1",
      section: "A",
      gr_number: "1003",
      student_name: "Bilal Hussain",
      status: "Leave",
      remarks: "Medical leave",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleData);
  worksheet["!cols"] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 10 },
    { wch: 12 },
    { wch: 22 },
    { wch: 12 },
    { wch: 20 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Student_Attendance");
  XLSX.writeFile(workbook, "student_attendance_template.xlsx");
};
