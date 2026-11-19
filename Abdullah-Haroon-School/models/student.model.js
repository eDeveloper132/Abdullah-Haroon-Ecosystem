import mongoose, { Schema } from "mongoose";
const StudentSchema = new Schema({
    gr_number: {
        type: String,
        required: [true, "GR Number is required"],
        unique: true,
        trim: true,
        index: true,
    },
    student_name: {
        type: String,
        required: [true, "Student name is required"],
        trim: true,
    },
    father_name: {
        type: String,
        required: [true, "Father name is required"],
        trim: true,
    },
    class_name: {
        type: String,
        required: [true, "Class name is required"],
        trim: true,
    },
    section: {
        type: String,
        default: "A",
        trim: true,
    },
    student_type: {
        type: String,
        default: "regular",
        trim: true,
    },
    fee_exempt: {
        type: Boolean,
        default: false,
    },
    status: {
        type: String,
        default: "active",
        trim: true,
    },
    admission_date: {
        type: Date,
        default: null,
    },
}, {
    timestamps: true,
});
export const Student = mongoose.models.Student || mongoose.model("Student", StudentSchema);
export default Student;
//# sourceMappingURL=student.model.js.map