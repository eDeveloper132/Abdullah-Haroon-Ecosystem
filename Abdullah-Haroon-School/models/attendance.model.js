import mongoose, { Schema } from "mongoose";
const AttendanceSchema = new Schema({
    date: {
        type: String,
        required: true,
        index: true,
    },
    teacher_id: {
        type: String,
        required: true,
        index: true,
    },
    teacher_name: {
        type: String,
        required: true,
    },
    designation: {
        type: String,
        default: "Teacher",
    },
    status: {
        type: String,
        enum: ["Present", "Absent", "Late", "Leave", "Half-Day"],
        default: "Present",
        index: true,
    },
    check_in_time: {
        type: String,
        default: "",
    },
    check_out_time: {
        type: String,
        default: "",
    },
    remarks: {
        type: String,
        default: "",
    },
    marked_by: {
        type: String,
        default: "Miss Hina",
    },
}, {
    timestamps: true,
});
// Compound unique index ensuring only one record per teacher per day
AttendanceSchema.index({ date: 1, teacher_id: 1 }, { unique: true });
export const Attendance = mongoose.models.Attendance || mongoose.model("Attendance", AttendanceSchema);
//# sourceMappingURL=attendance.model.js.map