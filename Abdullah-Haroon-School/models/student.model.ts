import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IStudent extends Document {
  gr_number: string;
  student_name: string;
  father_name: string;
  class_name: string;
  section: string;
  student_type: string;
  fee_exempt: boolean;
  status: string;
  admission_date?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const StudentSchema: Schema<IStudent> = new Schema(
  {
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
  },
  {
    timestamps: true,
  }
);

// Enforce core business rule: Orphanage students are fee_exempt
StudentSchema.pre("save", function () {
  if (this.student_type && this.student_type.toLowerCase() === "orphanage") {
    this.fee_exempt = true;
    this.student_type = "Orphanage";
  }
});

export const Student: Model<IStudent> =
  mongoose.models.Student || mongoose.model<IStudent>("Student", StudentSchema);

export default Student;
