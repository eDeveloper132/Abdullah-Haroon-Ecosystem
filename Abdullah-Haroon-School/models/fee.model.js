import mongoose, { Schema } from "mongoose";
const FeeStructureSchema = new Schema({
    class_name: {
        type: String,
        required: [true, "Class name is required"],
        unique: true,
        trim: true,
        index: true,
    },
    monthly_tuition_fee: {
        type: Number,
        required: [true, "Monthly tuition fee is required"],
        default: 0,
        min: 0,
    },
    admission_fee: {
        type: Number,
        required: [true, "Admission fee is required"],
        default: 0,
        min: 0,
    },
    due_day_of_month: {
        type: Number,
        default: 10,
        min: 1,
        max: 31,
    },
    late_fee_amount: {
        type: Number,
        default: 0,
        min: 0,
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
export const FeeStructure = mongoose.models.FeeStructure ||
    mongoose.model("FeeStructure", FeeStructureSchema);
export default FeeStructure;
//# sourceMappingURL=fee.model.js.map