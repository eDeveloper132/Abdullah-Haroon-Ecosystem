import mongoose, { Schema } from "mongoose";
const StudentAttendanceSchema = new Schema({
    date: {
        type: String,
        required: true,
        index: true,
    },
    gr_number: {
        type: String,
        required: true,
        index: true,
    },
    student_name: {
        type: String,
        required: true,
    },
    class_name: {
        type: String,
        required: true,
        index: true,
    },
    section: {
        type: String,
        default: "",
    },
    status: {
        type: String,
        enum: ["Present", "Absent", "Leave", "Late"],
        default: "Present",
        index: true,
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
// Compound unique index ensuring only one attendance record per student per date
StudentAttendanceSchema.index({ date: 1, gr_number: 1 }, { unique: true });
export const StudentAttendance = mongoose.models.StudentAttendance ||
    mongoose.model("StudentAttendance", StudentAttendanceSchema);
//# sourceMappingURL=student-attendance.model.js.map