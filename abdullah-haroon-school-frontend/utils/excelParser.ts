import * as XLSX from "xlsx";
import type { ParsedStudentRow } from "../types/student";
import type { ParsedFeeRow } from "../types/fee";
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

  return rawData.map((raw, idx) => {
    const mapped = mapStudentRow(raw);
    const gr_number = mapped.gr_number !== undefined ? String(mapped.gr_number).trim() : "";
    const student_name = mapped.student_name ? String(mapped.student_name).trim() : "";
    const father_name = mapped.father_name ? String(mapped.father_name).trim() : "";
    const class_name = mapped.class_name ? String(mapped.class_name).trim() : "";
    const section = mapped.section ? String(mapped.section).trim() : "";
    const student_type = mapped.student_type ? String(mapped.student_type).trim() : "Regular";
    const status = mapped.status ? (String(mapped.status).trim().toLowerCase() === "left" ? "Left" : "Active") : "Active";
    const isOrphanage = student_type.toLowerCase() === "orphanage" || student_type.toLowerCase() === "orphan";
    const fee_exempt = isOrphanage ? true : parseBooleanValue(mapped.fee_exempt);
    const monthly_fee = isOrphanage ? 0 : parseNumberValue(mapped.monthly_fee, 0);
    const admission_date = formatDateValue(mapped.admission_date);

    const errors: string[] = [];
    if (!gr_number) errors.push("GR # missing");
    if (!student_name) errors.push("Name missing");
    if (!father_name) errors.push("Father name missing");
    if (!class_name) errors.push("Class missing");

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
      class_name: "Prep",
      monthly_tuition_fee: 1600,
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
