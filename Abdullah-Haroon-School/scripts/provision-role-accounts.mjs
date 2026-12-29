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
const verifyOnly = args.has("--verify-only") || !args.has("--apply");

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
  { timestamps: true, collection: "school_users" }
);

const CounterSchema = new mongoose.Schema(
  { _id: { type: String, required: true }, seq: { type: Number, required: true, default: 0 } },
  { collection: "system_counters", versionKey: false }
);

async function main() {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  const User = mongoose.models.User || mongoose.model("User", UserSchema);
  const Counter = mongoose.models.Counter || mongoose.model("Counter", CounterSchema);

  if (!verifyOnly) {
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
    .select("name email role active email_verified")
    .sort({ role: 1, email: 1 })
    .lean();
  const bootstrapLock = await Counter.findById("AUTH_BOOTSTRAP_ADMIN").lean();

  console.log(`Mode: ${verifyOnly ? "VERIFY-ONLY (read-only)" : "APPLY"}`);
  console.log(`AUTH_BOOTSTRAP_ADMIN lock present: ${Boolean(bootstrapLock)}`);
  console.log(`Total school_users: ${users.length}`);
  for (const u of users) {
    console.log(
      `- ${u.email} | role=${u.role} | active=${u.active} | email_verified=${u.email_verified === true}`
    );
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Provision/verify error:", err.message || err);
  process.exit(1);
});
