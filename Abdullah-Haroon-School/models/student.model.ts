import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IStudent extends Document {
  gr_number: string;
  student_name: string;
  father_name: string;
  class_name: string;
  section?: string;
  student_type: "Regular" | "Orphanage" | string;
  monthly_fee: number;
  fee_exempt: boolean;
  status: "Active" | "Left" | string;
  admission_date?: Date | null;
  left_date?: Date | null;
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
      default: "",
      trim: true,
    },
    student_type: {
      type: String,
      default: "Regular",
      trim: true,
    },
    monthly_fee: {
      type: Number,
      default: 0,
      min: 0,
    },
    fee_exempt: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      default: "Active",
      trim: true,
      index: true,
    },
    admission_date: {
      type: Date,
      default: null,
    },
    left_date: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Enforce core business rules:
// 1. Normalize gr_number to trimmed uppercase
// 2. Orphanage students have monthly_fee = 0 and fee_exempt = true permanently
// 3. Regular students strictly have fee_exempt = false (No Discounts Policy)
// 4. Normalize status to "Active" | "Left"
StudentSchema.pre("save", function () {
  if (this.gr_number) {
    this.gr_number = this.gr_number.trim().toUpperCase();
  }
  const normalizedType = (this.student_type || "Regular").trim().toLowerCase();
  if (
    normalizedType === "orphanage" ||
    normalizedType === "orphan" ||
    normalizedType === "ashiana" ||
    normalizedType === "dar-ul-kafala"
  ) {
    this.student_type = "Orphanage";
    this.fee_exempt = true;
    this.monthly_fee = 0;
  } else {
    this.student_type = "Regular";
    this.fee_exempt = false;
  }
  if (this.status) {
    const s = this.status.trim().toLowerCase();
    this.status = s === "left" ? "Left" : "Active";
    if (this.status === "Left" && !this.left_date) {
      this.left_date = new Date();
    } else if (this.status === "Active") {
      this.left_date = null;
    }
  }
});

export const Student: Model<IStudent> =
  mongoose.models.Student || mongoose.model<IStudent>("Student", StudentSchema);

export default Student;
