import { Teacher, type ITeacher } from "../models/teacher.model.js";
import { recordAuditEvent } from "./audit.service.js";
import { escapeRegex, parseNumber } from "../utils/parsers.js";

export interface CreateTeacherInput {
  teacher_id?: string;
  name: string;
  father_or_husband_name?: string;
  cnic?: string;
  phone?: string;
  email?: string;
  qualification?: string;
  designation?: string;
  subject_specialization?: string;
  assigned_classes?: string[] | string;
  joining_date?: Date | string;
  monthly_base_salary: number;
  status?: "Active" | "Left";
  address?: string;
  bank_account_info?: string;
  notes?: string;
}

/**
 * Generate sequential teacher ID e.g. TCH-001, TCH-002...
 */
export const getNextTeacherId = async (): Promise<string> => {
  const latest = await Teacher.findOne({ teacher_id: /^TCH-\d+$/ })
    .sort({ teacher_id: -1 })
    .lean();

  if (!latest) {
    return "TCH-001";
  }

  const match = latest.teacher_id.match(/^TCH-(\d+)$/);
  if (match && match[1]) {
    const nextSeq = parseInt(match[1], 10) + 1;
    return `TCH-${String(nextSeq).padStart(3, "0")}`;
  }

  return "TCH-001";
};

/**
 * Create a new teacher record
 */
export const createTeacher = async (payload: CreateTeacherInput, operator = "Miss Hina") => {
  const teacher_id = payload.teacher_id?.trim() || (await getNextTeacherId());

  // Check if teacher_id already exists
  const existing = await Teacher.findOne({ teacher_id });
  if (existing) {
    return {
      success: false,
      message: `Teacher with ID "${teacher_id}" already exists.`,
      data: null,
    };
  }

  let assigned_classes: string[] = [];
  if (Array.isArray(payload.assigned_classes)) {
    assigned_classes = payload.assigned_classes;
  } else if (typeof payload.assigned_classes === "string" && payload.assigned_classes.trim()) {
    assigned_classes = payload.assigned_classes.split(",").map((c) => c.trim()).filter(Boolean);
  }

  const teacher = new Teacher({
    teacher_id,
    name: payload.name.trim(),
    father_or_husband_name: payload.father_or_husband_name?.trim() || "",
    cnic: payload.cnic?.trim() || "",
    phone: payload.phone?.trim() || "",
    email: payload.email?.trim() || "",
    qualification: payload.qualification?.trim() || "",
    designation: payload.designation?.trim() || "Teacher",
    subject_specialization: payload.subject_specialization?.trim() || "",
    assigned_classes,
    joining_date: payload.joining_date ? new Date(payload.joining_date) : new Date(),
    monthly_base_salary: Math.max(0, parseNumber(payload.monthly_base_salary, 0)),
    status: payload.status === "Left" ? "Left" : "Active",
    left_date: payload.status === "Left" ? new Date() : null,
    address: payload.address?.trim() || "",
    bank_account_info: payload.bank_account_info?.trim() || "Cash",
    notes: payload.notes || "",
  });

  const saved = await teacher.save();

  // Log in Audit Trail
  recordAuditEvent({
    action: "TEACHER_CREATED",
    action_category: "Administrative",
    entity_type: "Teacher",
    entity_id: saved.teacher_id,
    operator_name: operator,
    operator_id: "USR-102",
    description: `Teacher ${saved.name} (ID #${saved.teacher_id}) registered with salary PKR ${saved.monthly_base_salary}.`,
    severity: "Success",
    details: { teacher_id: saved.teacher_id, name: saved.name, designation: saved.designation, salary: saved.monthly_base_salary },
  }).catch(() => {});

  return {
    success: true,
    message: `Teacher ${saved.name} (ID #${saved.teacher_id}) successfully created.`,
    data: saved,
  };
};

/**
 * Fetch paginated teachers with search and filters
 */
export const fetchTeachers = async (params: {
  page?: number | undefined;
  limit?: number | undefined;
  q?: string | undefined;
  status?: string | undefined;
  designation?: string | undefined;
} = {}) => {
  const page = Math.max(1, Number(params.page) || 1);
  const limit = Math.max(1, Number(params.limit) || 10);
  const skip = (page - 1) * limit;

  const query: Record<string, any> = {};

  if (params.status && params.status.toLowerCase() !== "all") {
    query.status = { $regex: new RegExp(`^${escapeRegex(params.status)}$`, "i") };
  }

  if (params.designation && params.designation.toLowerCase() !== "all") {
    query.designation = { $regex: new RegExp(`^${escapeRegex(params.designation)}$`, "i") };
  }

  if (params.q && params.q.trim()) {
    const safeQ = escapeRegex(params.q.trim());
    query.$or = [
      { teacher_id: { $regex: safeQ, $options: "i" } },
      { name: { $regex: safeQ, $options: "i" } },
      { phone: { $regex: safeQ, $options: "i" } },
      { cnic: { $regex: safeQ, $options: "i" } },
      { subject_specialization: { $regex: safeQ, $options: "i" } },
      { designation: { $regex: safeQ, $options: "i" } },
    ];
  }

  const [data, total] = await Promise.all([
    Teacher.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Teacher.countDocuments(query),
  ]);

  return {
    success: true,
    data,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit) || 1,
    count: data.length,
  };
};

/**
 * Get teacher by MongoDB ID or teacher_id
 */
export const getTeacherById = async (idOrTeacherId: string) => {
  let teacher = null;
  if (idOrTeacherId.match(/^[0-9a-fA-F]{24}$/)) {
    teacher = await Teacher.findById(idOrTeacherId).lean();
  }
  if (!teacher) {
    teacher = await Teacher.findOne({ teacher_id: idOrTeacherId.trim() }).lean();
  }

  if (!teacher) {
    return {
      success: false,
      message: `Teacher with identifier "${idOrTeacherId}" not found.`,
      data: null,
    };
  }

  return {
    success: true,
    data: teacher,
  };
};

/**
 * Update teacher profile
 */
export const updateTeacher = async (
  idOrTeacherId: string,
  updates: Partial<CreateTeacherInput>,
  operator = "Miss Hina"
) => {
  let filter: any = { teacher_id: idOrTeacherId.trim() };
  if (idOrTeacherId.match(/^[0-9a-fA-F]{24}$/)) {
    filter = { _id: idOrTeacherId };
  }

  if (updates.monthly_base_salary !== undefined) {
    updates.monthly_base_salary = Math.max(0, parseNumber(updates.monthly_base_salary, 0));
  }

  if (typeof updates.assigned_classes === "string") {
    updates.assigned_classes = updates.assigned_classes.split(",").map((c) => c.trim()).filter(Boolean);
  }

  if (updates.status) {
    const isLeft = updates.status.toLowerCase() === "left";
    updates.status = isLeft ? "Left" : "Active";
    (updates as any).left_date = isLeft ? new Date() : null;
  }

  const updated = await Teacher.findOneAndUpdate(filter, { $set: updates }, { new: true });
  if (!updated) {
    return {
      success: false,
      message: `Teacher with identifier "${idOrTeacherId}" not found.`,
      data: null,
    };
  }

  // Audit log
  recordAuditEvent({
    action: "TEACHER_UPDATED",
    action_category: "Administrative",
    entity_type: "Teacher",
    entity_id: updated.teacher_id,
    operator_name: operator,
    operator_id: "USR-102",
    description: `Teacher ${updated.name} (ID #${updated.teacher_id}) profile updated.`,
    severity: "Info",
    details: updates,
  }).catch(() => {});

  return {
    success: true,
    message: `Teacher ${updated.name} (ID #${updated.teacher_id}) updated successfully.`,
    data: updated,
  };
};

/**
 * Toggle teacher active/left lifecycle status
 */
export const toggleTeacherStatus = async (
  idOrTeacherId: string,
  targetStatus: "Active" | "Left",
  operator = "Miss Hina"
) => {
  const isLeft = targetStatus.toLowerCase() === "left";
  return updateTeacher(
    idOrTeacherId,
    {
      status: isLeft ? "Left" : "Active",
    },
    operator
  );
};

/**
 * Delete a teacher record
 */
export const deleteTeacher = async (idOrTeacherId: string, operator = "Miss Hina") => {
  let deleted = null;
  if (idOrTeacherId.match(/^[0-9a-fA-F]{24}$/)) {
    deleted = await Teacher.findByIdAndDelete(idOrTeacherId);
  }
  if (!deleted) {
    deleted = await Teacher.findOneAndDelete({ teacher_id: idOrTeacherId.trim() });
  }

  if (!deleted) {
    return {
      success: false,
      message: `Teacher with identifier "${idOrTeacherId}" not found.`,
      data: null,
    };
  }

  // Audit log
  recordAuditEvent({
    action: "TEACHER_DELETED",
    action_category: "Administrative",
    entity_type: "Teacher",
    entity_id: deleted.teacher_id,
    operator_name: operator,
    operator_id: "USR-102",
    description: `Teacher ${deleted.name} (ID #${deleted.teacher_id}) removed from system.`,
    severity: "Critical",
  }).catch(() => {});

  return {
    success: true,
    message: `Teacher ${deleted.name} (ID #${deleted.teacher_id}) successfully deleted.`,
    data: deleted,
  };
};

/**
 * Compute aggregate teacher statistics
 */
export const computeTeacherStats = async () => {
  const [total, active, left, salaryAgg, designationBreakdown] = await Promise.all([
    Teacher.countDocuments(),
    Teacher.countDocuments({ status: "Active" }),
    Teacher.countDocuments({ status: "Left" }),
    Teacher.aggregate([
      { $match: { status: "Active" } },
      { $group: { _id: null, totalMonthlySalary: { $sum: "$monthly_base_salary" } } },
    ]),
    Teacher.aggregate([
      { $group: { _id: "$designation", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  return {
    total,
    active,
    left,
    totalMonthlyPayroll: salaryAgg[0]?.totalMonthlySalary || 0,
    designationBreakdown,
  };
};
