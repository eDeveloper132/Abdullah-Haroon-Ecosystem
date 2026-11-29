import mongoose, { Schema } from "mongoose";
const TeacherSchema = new Schema({
    teacher_id: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        index: true,
    },
    name: {
        type: String,
        required: true,
        trim: true,
        index: true,
    },
    father_or_husband_name: {
        type: String,
        trim: true,
        default: "",
    },
    cnic: {
        type: String,
        trim: true,
        default: "",
    },
    phone: {
        type: String,
        trim: true,
        default: "",
    },
    email: {
        type: String,
        trim: true,
        default: "",
    },
    qualification: {
        type: String,
        trim: true,
        default: "",
    },
    designation: {
        type: String,
        trim: true,
        default: "Teacher",
    },
    subject_specialization: {
        type: String,
        trim: true,
        default: "",
    },
    assigned_classes: {
        type: [String],
        default: [],
    },
    joining_date: {
        type: Date,
        default: () => new Date(),
    },
    monthly_base_salary: {
        type: Number,
        required: true,
        default: 0,
        min: 0,
    },
    status: {
        type: String,
        enum: ["Active", "Left"],
        default: "Active",
        index: true,
    },
    left_date: {
        type: Date,
        default: null,
    },
    address: {
        type: String,
        trim: true,
        default: "",
    },
    bank_account_info: {
        type: String,
        trim: true,
        default: "Cash",
    },
    notes: {
        type: String,
        default: "",
    },
}, {
    timestamps: true,
});
export const Teacher = mongoose.models.Teacher || mongoose.model("Teacher", TeacherSchema);
//# sourceMappingURL=teacher.model.js.map