import mongoose, { Schema } from "mongoose";
const AuditLogSchema = new Schema({
    action: {
        type: String,
        required: [true, "Action is required"],
        index: true,
        trim: true,
    },
    action_category: {
        type: String,
        required: true,
        index: true,
        default: "Administrative",
        enum: [
            "Financial",
            "Billing",
            "Student_Lifecycle",
            "Administrative",
            "Security",
            "Faculty",
            "Attendance",
            "Payroll",
        ],
    },
    entity_type: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    entity_id: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    student_gr: {
        type: String,
        trim: true,
        index: true,
        default: "",
    },
    student_name: {
        type: String,
        trim: true,
        default: "",
    },
    class_name: {
        type: String,
        trim: true,
        default: "",
    },
    amount: {
        type: Number,
        default: 0,
    },
    operator_name: {
        type: String,
        required: true,
        default: "Miss Hina",
        trim: true,
    },
    operator_id: {
        type: String,
        required: true,
        default: "USR-102",
        trim: true,
        index: true,
    },
    description: {
        type: String,
        required: true,
        trim: true,
    },
    severity: {
        type: String,
        default: "Info",
        enum: ["Info", "Success", "Warning", "Critical"],
    },
    details: {
        type: Schema.Types.Mixed,
        default: {},
    },
    created_date: {
        type: String,
        required: true,
        index: true,
        trim: true,
    },
    created_time: {
        type: String,
        required: true,
        trim: true,
    },
}, {
    timestamps: true,
    collection: "audit_logs",
});
AuditLogSchema.index({ created_date: -1, createdAt: -1 });
export const AuditLog = mongoose.models.AuditLog || mongoose.model("AuditLog", AuditLogSchema);
export default AuditLog;
//# sourceMappingURL=audit.model.js.map