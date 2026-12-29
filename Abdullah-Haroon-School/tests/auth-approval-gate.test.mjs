#!/usr/bin/env node
/**
 * Persistent Zero-DB Automated Test Suite for Mandatory Email Verification &
 * Administrator Approval Gate Invariants (PHR-0037 / PHR-0038).
 *
 * Strictly zero database connections or mutations.
 * Run:
 *   node Abdullah-Haroon-School/tests/auth-approval-gate.test.mjs
 */

import assert from "node:assert/strict";
import { User } from "../models/user.model.js";
import {
  parseAdminAccessPatchBody,
  assertTargetEligibleForApproval,
} from "../controllers/auth.controller.js";

// 1. Schema defaults fail closed
const newUser = new User({
  name: "Test Applicant",
  email: "applicant@example.test",
  password_hash: "not-a-real-hash",
});
assert.equal(newUser.active, false, "New accounts must default to active=false");
assert.equal(newUser.email_verified, false, "New accounts must default to email_verified=false");
assert.equal(newUser.approved_at, null);
assert.equal(newUser.approved_by_id, null);
assert.equal(newUser.approved_by_name, null);
assert.equal(newUser.deactivated_at, null);

// 2. Admin PATCH endpoint can NEVER manufacture or mutate email_verified
const bypassAttempt1 = parseAdminAccessPatchBody({
  email_verified: true,
  active: true,
});
assert.equal(bypassAttempt1.ok, false);
assert.equal(bypassAttempt1.status, 400);
assert.match(bypassAttempt1.message, /email_verified cannot be modified/i);

const bypassAttempt2 = parseAdminAccessPatchBody({ email_verified: false });
assert.equal(bypassAttempt2.ok, false);
assert.equal(bypassAttempt2.status, 400);

// 3. Valid Admin PATCH payloads succeed; malformed/empty payloads fail 400
const validPatch = parseAdminAccessPatchBody({ active: true, role: "teacher" });
assert.equal(validPatch.ok, true);
assert.equal(validPatch.active, true);
assert.equal(validPatch.role, "teacher");

const emptyPatch = parseAdminAccessPatchBody({});
assert.equal(emptyPatch.ok, false);
assert.equal(emptyPatch.status, 400);

const invalidRolePatch = parseAdminAccessPatchBody({ role: "superadmin" });
assert.equal(invalidRolePatch.ok, false);
assert.equal(invalidRolePatch.status, 400);

// 4. Target eligibility strictly requires existing DB email_verified === true
const unverifiedEligibility = assertTargetEligibleForApproval({ email_verified: false });
assert.equal(unverifiedEligibility.ok, false);
assert.equal(unverifiedEligibility.status, 400);

const verifiedEligibility = assertTargetEligibleForApproval({ email_verified: true });
assert.equal(verifiedEligibility.ok, true);

console.log("ALL_AUTH_APPROVAL_GATE_TESTS_PASSED");
