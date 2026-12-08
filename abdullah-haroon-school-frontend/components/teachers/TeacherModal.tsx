"use client";

import React, { useState, useEffect } from "react";
import type { TeacherRecord } from "../../types/teacher";

interface TeacherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<TeacherRecord>) => Promise<boolean>;
  teacher?: TeacherRecord | null;
}

export const TeacherModal: React.FC<TeacherModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  teacher,
}) => {
  const isEditing = Boolean(teacher);

  const [name, setName] = useState("");
  const [fatherOrHusbandName, setFatherOrHusbandName] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [cnic, setCnic] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [qualification, setQualification] = useState("");
  const [designation, setDesignation] = useState("Senior Teacher");
  const [subjectSpecialization, setSubjectSpecialization] = useState("");
  const [assignedClasses, setAssignedClasses] = useState("");
  const [monthlyBaseSalary, setMonthlyBaseSalary] = useState<number | string>(25000);
  const [status, setStatus] = useState<"Active" | "Left">("Active");
  const [address, setAddress] = useState("");
  const [bankAccountInfo, setBankAccountInfo] = useState("Cash");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (teacher) {
      setName(teacher.name || "");
      setFatherOrHusbandName(teacher.father_or_husband_name || "");
      setTeacherId(teacher.teacher_id || "");
      setCnic(teacher.cnic || "");
      setPhone(teacher.phone || "");
      setEmail(teacher.email || "");
      setQualification(teacher.qualification || "");
      setDesignation(teacher.designation || "Senior Teacher");
      setSubjectSpecialization(teacher.subject_specialization || "");
      setAssignedClasses(Array.isArray(teacher.assigned_classes) ? teacher.assigned_classes.join(", ") : "");
      setMonthlyBaseSalary(teacher.monthly_base_salary ?? 25000);
      setStatus(teacher.status || "Active");
      setAddress(teacher.address || "");
      setBankAccountInfo(teacher.bank_account_info || "Cash");
      setNotes(teacher.notes || "");
    } else {
      setName("");
      setFatherOrHusbandName("");
      setTeacherId("");
      setCnic("");
      setPhone("");
      setEmail("");
      setQualification("");
      setDesignation("Senior Teacher");
      setSubjectSpecialization("");
      setAssignedClasses("");
      setMonthlyBaseSalary(25000);
      setStatus("Active");
      setAddress("");
      setBankAccountInfo("Cash");
      setNotes("");
    }
    setErrorMsg("");
  }, [teacher, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Teacher name is strictly required.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");

    const payload: Partial<TeacherRecord> = {
      name: name.trim(),
      father_or_husband_name: fatherOrHusbandName.trim(),
      cnic: cnic.trim(),
      phone: phone.trim(),
      email: email.trim(),
      qualification: qualification.trim(),
      designation: designation.trim(),
      subject_specialization: subjectSpecialization.trim(),
      assigned_classes: assignedClasses.split(",").map((c) => c.trim()).filter(Boolean),
      monthly_base_salary: Number(monthlyBaseSalary) || 0,
      status,
      address: address.trim(),
      bank_account_info: bankAccountInfo.trim(),
      notes: notes.trim(),
    };

    if (teacherId.trim()) {
      payload.teacher_id = teacherId.trim();
    }

    const success = await onSubmit(payload);
    setIsSubmitting(false);
    if (success) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative z-10 w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight text-white leading-tight">
                {isEditing ? `Edit Teacher: ${teacher?.name}` : "Register New Teacher"}
              </h3>
              <p className="text-[11px] text-slate-400">
                Official faculty registry • Haji Abdullah Haroon School Ecosystem
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 font-semibold text-xs flex items-center gap-2">
              <svg className="w-4 h-4 text-red-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Teacher Name */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sir Muhammad Asif"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Father / Husband Name */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Father / Husband Name
              </label>
              <input
                type="text"
                value={fatherOrHusbandName}
                onChange={(e) => setFatherOrHusbandName(e.target.value)}
                placeholder="e.g. Abdul Rahim"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Teacher ID (Optional / Auto) */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Teacher ID {isEditing ? "(Fixed)" : "(Leave blank for Auto TCH-XXX)"}
              </label>
              <input
                type="text"
                disabled={isEditing}
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                placeholder="e.g. TCH-001"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 disabled:opacity-70 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* CNIC */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                CNIC Number
              </label>
              <input
                type="text"
                value={cnic}
                onChange={(e) => setCnic(e.target.value)}
                placeholder="42101-XXXXXXX-X"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0300-XXXXXXX"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="teacher@school.edu.pk"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Designation */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Designation
              </label>
              <select
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="Senior Teacher">Senior Teacher</option>
                <option value="Junior Teacher">Junior Teacher</option>
                <option value="Subject Specialist">Subject Specialist</option>
                <option value="Headmaster">Headmaster</option>
                <option value="Qari / Islamic Studies">Qari / Islamic Studies</option>
                <option value="Physical Instructor">Physical Instructor</option>
                <option value="Admin Staff">Admin Staff</option>
              </select>
            </div>

            {/* Subject Specialization */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Subject Specialization
              </label>
              <input
                type="text"
                value={subjectSpecialization}
                onChange={(e) => setSubjectSpecialization(e.target.value)}
                placeholder="e.g. Mathematics, English, Urdu"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Qualification */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Academic Qualification
              </label>
              <input
                type="text"
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                placeholder="e.g. M.Sc, B.Ed, M.A English"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Monthly Base Salary (PKR) */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Monthly Base Salary (PKR) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                step="500"
                required
                value={monthlyBaseSalary}
                onChange={(e) => setMonthlyBaseSalary(e.target.value)}
                placeholder="25000"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-emerald-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Assigned Classes */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Assigned Classes (comma separated)
              </label>
              <input
                type="text"
                value={assignedClasses}
                onChange={(e) => setAssignedClasses(e.target.value)}
                placeholder="Class 9, Class 10"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "Active" | "Left")}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
              >
                <option value="Active">Active (Teaching)</option>
                <option value="Left">Left / Resigned</option>
              </select>
            </div>
          </div>

          {/* Payment Method / Bank Account Info */}
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Salary Disbursal Mode & Account Info
            </label>
            <input
              type="text"
              value={bankAccountInfo}
              onChange={(e) => setBankAccountInfo(e.target.value)}
              placeholder="e.g. Cash or Habib Bank Ltd (Acc: 0123-45678901)"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {/* Address */}
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Residential Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Lyari, Karachi"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {/* Notes */}
          <div>
            <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1">
              Remarks & Administrative Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Additional notes..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500 resize-none"
            />
          </div>

          {/* Modal Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              {isSubmitting && (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              )}
              <span>{isEditing ? "Save Changes" : "Register Teacher"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
