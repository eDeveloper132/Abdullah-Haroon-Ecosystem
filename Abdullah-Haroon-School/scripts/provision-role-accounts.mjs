#!/usr/bin/env node
/**
 * Secret-free Account Verification & Provisioning Utility for `school_users`.
 *
 * Read-only audit mode (safe for production verification, zero DB writes):
 *   node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --verify-only
 *
 * Provisioning mode (requires explicit env vars — zero hardcoded passwords):
 *   ADMIN_EMAIL=bsse2580127@szabist.pk \
 *   DEMO_STUDENT_PASSWORD=... \
 *   DEMO_TEACHER_PASSWORD=... \
 *   DEMO_CASHIER_PASSWORD=... \
 *   node Abdullah-Haroon-School/scripts/provision-role-accounts.mjs --apply
 */

import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, "..");

const require = createRequire(path.join(BACKEND_ROOT, "package.json"));
const dotenv = require("dotenv");
dotenv.config({ path: path.join(BACKEND_ROOT, ".env") });

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const args = new Set(process.argv.slice(2));
const applyMode = args.has("--apply");
const ensureIndexesOnly = args.has("--ensure-indexes") && !applyMode;
const verifyOnly = !applyMode && !ensureIndexesOnly;

const uri = (process.env.MONGODB_URI || "").trim();
if (!uri) {
  console.error("Error: MONGODB_URI is not configured in Abdullah-Haroon-School/.env");
  process.exit(1);
}

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password_hash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["admin", "staff", "teacher", "cashier", "student"],
      default: "staff",
    },
    gr_number: { type: String, trim: true, maxlength: 40, default: null },
    gr_number_normalized: { type: String, lowercase: true, trim: true, maxlength: 40, default: null },
    active: { type: Boolean, default: true },
    email_verified: { type: Boolean, default: false },
    email_verified_at: { type: Date, default: null },
    email_otp_hash: { type: String, default: null, select: false },
    email_otp_salt: { type: String, default: null, select: false },
    email_otp_expires_at: { type: Date, default: null, select: false },
    email_otp_attempts: { type: Number, default: 0, select: false },
    email_otp_last_sent_at: { type: Date, default: null, select: false },
    last_login_at: { type: Date, default: null },
  },
  { timestamps: true, collection: "school_users", autoIndex: !verifyOnly }
);

const CounterSchema = new mongoose.Schema(
  { _id: { type: String, required: true }, seq: { type: Number, required: true, default: 0 } },
  { collection: "system_counters", versionKey: false }
);

const StudentReadSchema = new mongoose.Schema(
  { gr_number: String, student_name: String, class_name: String, status: String },
  { collection: "students", strict: false }
);

UserSchema.index(
  { gr_number_normalized: 1 },
  {
    unique: true,
    name: "uniq_school_users_gr_number_normalized",
    partialFilterExpression: {
      gr_number_normalized: { $type: "string", $gt: "" },
    },
  }
);

async function main() {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const User = mongoose.models.User || mongoose.model("User", UserSchema);
  const Counter = mongoose.models.Counter || mongoose.model("Counter", CounterSchema);
  const Student = mongoose.models.StudentRead || mongoose.model("StudentRead", StudentReadSchema);

  if (ensureIndexesOnly || applyMode) {
    await User.createIndexes();
    console.log("Ensured school_users indexes (including uniq_school_users_gr_number_normalized).");
  }

  if (applyMode) {
    const now = new Date();
    const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();

    if (adminEmail) {
      const updatedAdmin = await User.findOneAndUpdate(
        { email: adminEmail },
        {
          $set: {
            role: "admin",
            active: true,
            email_verified: true,
            email_otp_hash: null,
            email_otp_salt: null,
            email_otp_expires_at: null,
            email_otp_attempts: 0,
          },
          $setOnInsert: {},
        },
        { returnDocument: "after" }
      ).lean();

      if (updatedAdmin) {
        if (!updatedAdmin.email_verified_at) {
          await User.updateOne(
            { _id: updatedAdmin._id },
            { $set: { email_verified_at: now } }
          );
        }
        await Counter.findOneAndUpdate(
          { _id: "AUTH_BOOTSTRAP_ADMIN" },
          { $setOnInsert: { seq: 1 } },
          { upsert: true }
        );
        console.log(`Promoted admin: ${adminEmail}`);
      } else {
        console.warn(`Admin email not found in school_users: ${adminEmail}`);
      }
    }

    const demoDefs = [
      {
        name: "Demo Student",
        email: (process.env.DEMO_STUDENT_EMAIL || "student.demo@lnhschool.edu.pk").trim().toLowerCase(),
        role: "student",
        password: process.env.DEMO_STUDENT_PASSWORD || "",
      },
      {
        name: "Demo Teacher",
        email: (process.env.DEMO_TEACHER_EMAIL || "teacher.demo@lnhschool.edu.pk").trim().toLowerCase(),
        role: "teacher",
        password: process.env.DEMO_TEACHER_PASSWORD || "",
      },
      {
        name: "Demo Cashier",
        email: (process.env.DEMO_CASHIER_EMAIL || "cashier.demo@lnhschool.edu.pk").trim().toLowerCase(),
        role: "cashier",
        password: process.env.DEMO_CASHIER_PASSWORD || "",
      },
    ];

    for (const acct of demoDefs) {
      if (!acct.password || acct.password.length < 8) {
        console.log(`Skipping ${acct.role} (${acct.email}): password env var not provided.`);
        continue;
      }
      const passwordHash = await bcrypt.hash(acct.password, 12);
      await User.findOneAndUpdate(
        { email: acct.email },
        {
          $set: {
            name: acct.name,
            role: acct.role,
            active: true,
            email_verified: true,
            email_verified_at: now,
            password_hash: passwordHash,
            email_otp_hash: null,
            email_otp_salt: null,
            email_otp_expires_at: null,
            email_otp_attempts: 0,
          },
        },
        { upsert: true, returnDocument: "after" }
      );
      console.log(`Upserted ${acct.role}: ${acct.email}`);
    }
  }

  // Read-only verification summary (never exposes password hashes or OTP secrets)
  const users = await User.find()
    .select("name email role gr_number gr_number_normalized active email_verified")
    .sort({ role: 1, email: 1 })
    .lean();
  const bootstrapLock = await Counter.findById("AUTH_BOOTSTRAP_ADMIN").lean();
  const indexes = await User.collection.indexes().catch(() => []);
  const hasUniqueGrIndex = indexes.some(
    (idx) =>
      idx.name === "uniq_school_users_gr_number_normalized" ||
      (idx.unique === true && idx.key && idx.key.gr_number_normalized === 1)
  );

  // Check for duplicate, orphaned, or Left-student GR bindings (read-only)
  const seenGr = new Map();
  const duplicateGrs = [];
  const invalidGrBindings = [];
  const leftGrBindings = [];
  const unboundStudents = [];

  for (const u of users) {
    const gr = typeof u.gr_number === "string" && u.gr_number.trim() ? u.gr_number.trim() : null;
    if (u.role === "student" && !gr) {
      unboundStudents.push(u.email);
    }
    if (gr) {
      const norm = gr.toLowerCase();
      if (seenGr.has(norm)) {
        duplicateGrs.push(`${gr} (${seenGr.get(norm)} & ${u.email})`);
      } else {
        seenGr.set(norm, u.email);
      }
      const escaped = gr.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const studentExists = await Student.findOne({
        gr_number: { $regex: new RegExp(`^${escaped}$`, "i") },
      })
        .select("_id gr_number status")
        .lean();
      if (!studentExists) {
        invalidGrBindings.push(`${u.email} -> ${gr}`);
      } else if (String(studentExists.status || "").trim().toLowerCase() !== "active") {
        leftGrBindings.push(`${u.email} -> ${studentExists.gr_number} (status=${studentExists.status})`);
      }
    }
  }

  const modeLabel = applyMode
    ? "APPLY"
    : ensureIndexesOnly
    ? "ENSURE-INDEXES (schema index migration only, zero document writes)"
    : "VERIFY-ONLY (read-only)";
  console.log(`Mode: ${modeLabel}`);
  console.log(`AUTH_BOOTSTRAP_ADMIN lock present: ${Boolean(bootstrapLock)}`);
  console.log(`Unique GR partial index present: ${hasUniqueGrIndex}`);
  console.log(`Total school_users: ${users.length}`);
  for (const u of users) {
    const grLabel = u.gr_number ? u.gr_number : "null";
    console.log(
      `- ${u.email} | role=${u.role} | active=${u.active} | email_verified=${u.email_verified === true} | gr_number=${grLabel}`
    );
  }
  console.log(`Duplicate GR bindings: ${duplicateGrs.length}`);
  if (duplicateGrs.length > 0) console.warn(`  ! ${duplicateGrs.join(", ")}`);
  console.log(`Nonexistent/orphaned GR bindings: ${invalidGrBindings.length}`);
  if (invalidGrBindings.length > 0) console.warn(`  ! ${invalidGrBindings.join(", ")}`);
  console.log(`Left-student GR bindings: ${leftGrBindings.length}`);
  if (leftGrBindings.length > 0) console.warn(`  ! ${leftGrBindings.join(", ")}`);
  console.log(`Unbound student accounts: ${unboundStudents.length}`);
  if (unboundStudents.length > 0) {
    console.log(`  (Safe default — manual admin binding required in /admin/users: ${unboundStudents.join(", ")})`);
  }

  await mongoose.disconnect();

  if (duplicateGrs.length > 0 || invalidGrBindings.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Provision/verify error:", err.message || err);
  process.exit(1);
});
