# Full-Stack Technical, Security & Business-Rule Audit
## Abdullah Haroon School Backend & Frontend

**Audited Repositories:**
- **Backend:** `Abdullah-Haroon-School` (Express 5 + TypeScript + Mongoose 9 + Vercel Serverless)
- **Frontend:** `abdullah-haroon-school-frontend` (Next.js 16 + React 19 + Tailwind CSS 4)
- **Audit Date:** 2026-12-08
- **Audit Scope:** 100% read-only static codebase audit (zero database connections or mutations)

---

## 1. Executive Summary & Risk Scorecard

The Abdullah Haroon School Ecosystem has an impressive functional breadth (Students, Class Fees, Vouchers & Receipts, Faculty, Dual Attendance, Accounts & Payroll, and Audit Trail), **but currently suffers from severe production-blocking defects** in **Security**, **Financial Math / Ledger Integrity**, **Core Business Rule Enforcement**, and **Serverless Reliability**.

| Domain | Critical (P0) | High (P1) | Medium (P2) | Low (P3) | Overall Health |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Security & Authentication** | 5 | 7 | 2 | 2 | 🔴 Critical Risk |
| **Core Business Rules** | 3 | 1 | 1 | 0 | 🔴 Non-Compliant |
| **Financial & Data Integrity** | 3 | 8 | 2 | 0 | 🔴 Ledger Corruption Risk |
| **Architecture, Serverless & UX** | 2 | 7 | 12 | 4 | 🟠 Needs Refactoring |
| **Total Distinct Issues** | **13** | **23** | **17** | **6** | **Action Required** |

> [!CAUTION]
> **Top 5 Immediate Production Risks:**
> 1. **Zero Backend Authentication:** All 8 Express API routers are publicly exposed on the internet with wildcard CORS; the browser calls the backend directly, completely bypassing Next.js login.
> 2. **Exponential Arrears Compounding ($2^{n-1}$):** Monthly voucher generation re-sums `balance_remaining` across all prior unpaid vouchers, multiplying overdue balances exponentially every month.
> 3. **Broken Payment Reversal:** Reversing a paid voucher returns HTTP `400` even after mutating MongoDB, leaves `amount_paid` and `FeePayment` intact (corrupting revenue), and leaves `balance_remaining: 0` (making re-collection impossible).
> 4. **10,000x Currency Parsing Bug:** `parseNumber("Rs. 1,500")` strips `"Rs"` but keeps `"."`, turning `"Rs. 1,500"` into `0.15`.
> 5. **Sequential Numbering Crashes at `#1001` & Orphanage Gaps:** Lexicographic string sorting (`"999" > "1000"`) halts voucher/receipt/salary/expense creation past 999, and Orphanage skips burn `VCH` sequence numbers.

---

## 2. Architecture Diagnosis: Current vs. Target Trust Boundary

```mermaid
flowchart LR
    subgraph Current["Current Architecture (Broken Security & Reliability)"]
        B1["Browser (Client Components)"] -->|"Cookie checked only here"| N1["Next.js Middleware (Static SHA-256)"]
        B1 -->|"Direct unauthenticated fetch() to hardcoded prod URL"| E1["Express Backend (No Auth, CORS *, No DB middleware)"]
        E1 -->|"No transactions, N+1 loops"| M1["Production MongoDB Atlas"]
    end
```

```mermaid
flowchart LR
    subgraph Target["Recommended Architecture (Secure BFF + Atomic Ledger)"]
        B2["Browser"] -->|"HttpOnly Signed Per-User Session Cookie"| N2["Next.js Server / BFF Proxy (Auth + RBAC + Rate Limit)"]
        N2 -->|"Server-to-Server Signed Service JWT + Authenticated Operator Context"| E2["Express Backend (Auth Middleware + Zod Validation + Global connectDB)"]
        E2 -->|"MongoDB Transactions + Atomic Counters + BulkWrite"| M2["Production MongoDB Atlas"]
    end
```

---

## 3. Critical (P0) Findings — What Is Wrong & How To Do It Right

### P0-1. Completely Unauthenticated Backend + Direct Browser API Calls
- **Where:** [index.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/index.ts#L20-L50), all 7 frontend API clients (e.g., [studentApi.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/services/api/studentApi.ts#L4-L17), [voucherApi.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/services/api/voucherApi.ts#L9-L26), [accountApi.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/services/api/accountApi.ts#L9-L22))
- **What Is Wrong:**
  - The frontend enforces login only in [middleware.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/middleware.ts#L5-L32), while every client component calls `https://abdullah-haroon-school-backend.vercel.app/api/...` directly with zero credentials.
  - The Express backend mounts all 8 routers (`/api/data`, `/api/fee`, `/api/vouchers`, `/api/audit`, `/api/teachers`, `/api/attendance`, `/api/student-attendance`, `/api/accounts`) with `cors()` (`*`) and zero auth middleware.
  - Worse, all 7 frontend API files hardcode the live production backend URL as a fallback when `NEXT_PUBLIC_BACKEND_URL` is unset — meaning local dev runs silently mutate the **production database**.
- **How To Do It Right:**
  1. Remove `NEXT_PUBLIC_BACKEND_URL` from browser code and route all frontend API calls through an authenticated Next.js BFF proxy (`app/api/proxy/[...path]/route.ts`) that uses a server-only `BACKEND_API_URL` (throwing on missing env var, never defaulting to production).
  2. Add Express authentication & RBAC middleware globally before `/api/*` routes that verifies a signed JWT/service token, rejects unauthenticated requests with `401`, and restricts `cors({ origin: allowedOrigins, credentials: true })`.

---

### P0-2. Hardcoded Fallback Secret Code, Static Session Token & Brute-Force Exposure
- **Where:** [auth.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/utils/auth.ts#L11-L40), [login/route.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/app/api/auth/login/route.ts#L18-L40), [middleware.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/middleware.ts#L9-L11)
- **What Is Wrong:**
  - `DEFAULT_SECRET_CODE` is hardcoded in source control as a fallback if `process.env.SECRET_CODE` is missing.
  - `computeAuthToken()` generates the exact same static SHA-256 hash forever for every user — no user identity, no role, no expiry claim, and no revocation on logout.
  - Secret comparison uses `!==` / `===` (non-constant-time), and `/api/auth/login` has zero rate limiting or brute-force lockout.
- **How To Do It Right:**
  1. Delete `DEFAULT_SECRET_CODE` immediately; fail closed (`HTTP 503`) if auth secrets are unset, and rotate the production secret.
  2. Replace the shared secret code with per-user staff accounts (stored with `bcrypt` / `argon2` hashes) issuing short-lived, HMAC-signed JWTs (`jose`) or server-stored sessions containing `{ userId, name, role, jti, iat, exp }`.
  3. Use `crypto.timingSafeEqual` for secret/token checks and add rate limiting on `/api/auth/login`.

---

### P0-3. Open Redirect & DOM XSS (`javascript:` URI) in Login + Stored XSS in Salary Slip
- **Where:** [login/page.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/app/login/page.tsx#L8-L50), [SalaryManagementTab.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/components/accounts/SalaryManagementTab.tsx#L163-L210)
- **What Is Wrong:**
  - `login/page.tsx` assigns unvalidated `searchParams.get("from")` directly to `window.location.href`, enabling phishing (`/login?from=https://evil.example`) and DOM XSS (`/login?from=javascript:...`).
  - `SalaryManagementTab.tsx` writes unescaped database fields (`teacher_name`, `designation`, `paid_by`, `salary_slip_no`) into raw HTML via `printWindow.document.write(...)`.
- **How To Do It Right:**
  - Validate `from` strictly:
    ```ts
    const safeFrom =
      rawFrom.startsWith("/") && !rawFrom.startsWith("//") && !rawFrom.includes("\\")
        ? rawFrom
        : "/";
    ```
  - Replace `printWindow.document.write(...)` with a React printable modal using `@media print` (matching `ReceiptSlipModal`), or HTML-escape every interpolated field before rendering.

---

### P0-4. Exponential Arrears Compounding ($2^{n-1}$) & Double-Billing of Paid Arrears
- **Where:** [voucher.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/voucher.service.ts#L152-L175), [voucher.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/voucher.service.ts#L388-L412), [voucher.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/voucher.service.ts#L826)
- **What Is Wrong:**
  - `generateMonthlyVouchers` sums `balance_remaining` across **all** prior `Unpaid`/`Partial` vouchers (`billing_month: { $lt: billingMonth }`). Since Month 2's `balance_remaining` already includes Month 1's arrears, Month 3 adds `Month1 + Month2` (e.g., `1000 + 2000 = 3000` instead of `2000`), Month 4 adds `7000` instead of `3000` — compounding exponentially!
  - Paying Month 2 (which already includes Month 1's arrears) leaves Month 1 as `Unpaid`, so Month 3 bills Month 1's already-paid arrears **again**.
  - `createSingleVoucher` hardcodes `previous_arrears: 0`, silently dropping real student arrears.
- **How To Do It Right:**
  - Adopt a clean ledger model for arrears roll-forward: either carry forward ONLY the single most recent prior voucher's `balance_remaining` while marking superseded prior vouchers as `"CarriedForward"`, OR compute arrears exclusively from unpaid base monthly charges (`sum(monthly_fee - allocated_base_paid)` without re-summing `previous_arrears`) and allocate payments FIFO across prior unpaid vouchers inside a MongoDB transaction.
  - Share one canonical `calculateStudentArrears(grNumber, billingMonth)` helper between `generateMonthlyVouchers` and `createSingleVoucher`.

---

### P0-5. Broken Payment Reversal (`reverseFeeCollection`) Corrupts Ledgers & Always Returns HTTP 400
- **Where:** [voucher.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/voucher.service.ts#L667-L733), [voucher.controller.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/controllers/voucher.controller.ts#L234-L240)
- **What Is Wrong:**
  1. `reverseFeeCollection` returns `{ voucher }` **without `success: true`**, causing `reverseFeeHandler` to always respond with **HTTP 400** after already mutating MongoDB.
  2. It sets `payment_status = "Unpaid"`, but **never resets** `amount_paid`, `balance_remaining` (stays `0`!), `receipt_no`, `payment_date`, or `recorded_by_*`. Re-collecting fails forever because `balance_remaining === 0`, and `computeVoucherStats` still counts `amount_paid` as collected revenue.
  3. It never voids or offsets the corresponding `FeePayment` document, so Accounts Overview and Audit Stats permanently overstate income.
  4. It blocks reversing `"Partial"` vouchers, and `audit.service.ts:362` queries a nonexistent `is_reversed` field.
- **How To Do It Right:**
  - Execute reversal inside a MongoDB transaction (`session.withTransaction`):
    1. Allow reversing both `"Paid"` and `"Partial"` vouchers.
    2. Mark linked `FeePayment` records as `status: "Reversed"` (and exclude reversed payments from revenue aggregations) or insert an offsetting negative reversal entry.
    3. Reset `amount_paid = 0`, `balance_remaining = total_payable`, `receipt_no = null`, `payment_status = "Unpaid"`, `is_reversed = true` (added to schema).
    4. Return `{ success: true, message: "Payment reversed successfully", voucher }`.

---

### P0-6. Non-Atomic Financial Writes, Negative/Overpayment Loopholes & 10,000x Currency Parsing Bug
- **Where:** [parsers.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/utils/parsers.ts#L42-L52), [voucher.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/voucher.service.ts#L322-L412), [account.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/account.service.ts#L212-L236), [account.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/account.service.ts#L288-L309), [account.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/account.service.ts#L416-L438)
- **What Is Wrong:**
  1. **10,000x Currency Parser Bug:** `parseNumber("Rs. 1,500")` runs `val.replace(/[^0-9.-]/g, "")`, keeping the period from `"Rs."` to produce `".1500"` -> `parseFloat(".1500")` = **`0.15`**!
  2. **No MongoDB Transactions:** `paymentRecord.save()` and `voucher.save()` execute separately with no session or optimistic locking — crashes or double-clicks create orphaned receipts or double collections.
  3. **Silent Full Charge on Invalid Payment:** In `collectFee`, passing `payment_amount: 0`, `-500`, or `NaN` falls through to charging the **entire `currentBalance`** instead of returning HTTP `400`.
  4. **Unbounded Overpayment:** `disburseSalary`, `payExpenseDue`, and `createExpense` do not reject already-`Paid` records, `<= 0` amounts, or overpayments exceeding `net_salary` / `expense.amount`.
- **How To Do It Right:**
  - Fix `parseNumber` by stripping currency labels before parsing:
    ```ts
    const normalized = val.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
    return normalized ? Number(normalized[0]) : fallback;
    ```
  - Wrap `collectFee`, `reverseFeeCollection`, `disburseSalary`, and `payExpenseDue` in MongoDB transactions with atomic conditional guards (`balance_remaining >= amount`, `payment_status !== "Paid"`).
  - Explicitly reject `NaN`, `<= 0`, and `amount > balance` with HTTP `400`/`409` on both backend and frontend (`SalaryManagementTab`, `ExpensesManagementTab`, `FeeCollectionModal`) and add `useRef` + `Idempotency-Key` double-submit locks.

---

### P0-7. Orphanage Exemption & No-Discounts Policy Violated (Backend + Frontend)
- **Where:** [student.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/student.service.ts#L493-L526), [voucher.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/voucher.service.ts#L127-L138), [voucher.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/voucher.service.ts#L791-L811), [EditStudentModal.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/components/students/EditStudentModal.tsx#L44-L52), [ManualStudentForm.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/components/student-upload/ManualStudentForm.tsx#L37-L42), [CreateSingleVoucherModal.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/components/vouchers/CreateSingleVoucherModal.tsx#L116-L126)
- **What Is Wrong:**
  1. **Backend Update Bypass:** `StudentSchema.pre("save")` does not run on `findOneAndUpdate()`. Sending `{ monthly_fee: 3000, fee_exempt: false }` to `PUT /api/data/students/:id` without `student_type` corrupts an Orphanage student into a fee-paying student.
  2. **Frontend Sticky Exemption Bug:** In `EditStudentModal.tsx:49`, `fee_exempt: isOrphanage ? true : prev.fee_exempt` permanently leaves `fee_exempt: true` when switching an Orphanage student to Regular, and `ManualStudentForm.tsx:268` lets operators manually check `"Fee Exempted"` on Regular students.
  3. **Manual Discount Loophole:** `CreateSingleVoucherModal` and `createSingleVoucher` accept an arbitrary `base_fee` override (even `0`), enabling ad-hoc discounts in violation of the No Discounts Policy.
  4. **Orphanage Skips Burn Voucher Sequence Numbers:** `voucher.service.ts:127` increments `currentSeq++` *before* checking `if (isOrphanage) continue;` on line 135, creating permanent sequence gaps for every Orphanage student! Also, `AGENTS.md` specifies Orphanage students should receive `Exempt` zero-fee vouchers, whereas current code skips voucher creation entirely — reconcile this policy explicitly.
- **How To Do It Right:**
  - Enforce one server-side invariant on every create/update/bulk import: `fee_exempt = (student_type === "Orphanage")` and `monthly_fee = fee_exempt ? 0 : validatedClassOrStudentFee`. Load existing student before applying updates in `updateStudentById`.
  - Remove the standalone `fee_exempt` checkbox for Regular students and remove arbitrary `base_fee` overrides from single voucher creation.
  - Move `currentSeq++` after any skip guard (or issue `Exempt` Rs. 0 vouchers per `AGENTS.md`), and void unpaid vouchers if a student is reclassified to `Orphanage`.

---

### P0-8. Sequential Number Generators Crash at `#1001`, Race Under Concurrency & Have a Broken Integrity Verifier
- **Where:** [voucher.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/voucher.service.ts#L93-L128), [voucher.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/voucher.service.ts#L345-L369), [account.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/account.service.ts#L11-L55), [teacher.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/teacher.service.ts#L27-L98), [audit.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/audit.service.ts#L462-L538)
- **What Is Wrong:**
  1. **Lexicographic Sort Crash at `#1001`:** All 5 generators (`VCH`, `REC`, `SAL`, `EXP`, `TCH`) find the max ID using string sort (`.sort({ voucher_no: -1 })`). Because string `"999" > "1000"`, after `#1000` is created, the max query always returns `#999`, repeatedly computing `#1000` and crashing with `E11000` forever!
  2. **TOCTOU Race Conditions:** Read-max-then-insert fails under simultaneous requests.
  3. **Hard Deletes Break Sequences:** Hard-deleting records creates gaps or causes the deleted number to be reused.
  4. **Mathematically Broken Verifier & Fake "Verified" Badges:** `verifyIntegrityCheck` strips `YYYYMM` and merges all months into one array (so Month 2's `#001..#050` completely hides missing vouchers in Month 1!), `fetchAuditStats:462` hardcodes `sequentialAuditPassed: true`, and [AuditIntegrityModal.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/components/audit/AuditIntegrityModal.tsx#L205-L208) unconditionally displays a green `"Sequential Audit Passed"` badge even when anomalies exist!
- **How To Do It Right:**
  - Create a MongoDB `counters` collection and allocate numbers atomically via `Counter.findOneAndUpdate({ _id: "VCH-202612" }, { $inc: { seq: 1 } }, { upsert: true, new: true })` (or `$inc: { seq: batchSize }` for bulk runs).
  - Never hard-delete financial documents (`FeeVoucher`, `FeePayment`, `Salary`, `Expense`); use `Voided` status.
  - Rewrite `verifyIntegrityCheck()` to group by `YYYYMM` prefix, verify monotonic `1..N` per prefix against the counter high-water mark, and conditionally display the real status in the UI.

---

### P0-9. Broken Serverless MongoDB Connection Lifecycle (`connectDB` Missing in 5 of 8 Controllers)
- **Where:** [index.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/index.ts#L19), [mongoose.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/db/mongoose.ts#L5-L27), and controllers (`audit`, `teacher`, `attendance`, `student-attendance`, `account`)
- **What Is Wrong:**
  - `index.ts:19` runs a single top-level `await connectDB()` while `mongoose.ts:16` disables command buffering (`bufferCommands: false`).
  - 27 route handlers across 5 controllers never call `connectDB()`. Whenever Atlas drops an idle socket on a warm Vercel container, all 27 endpoints fail immediately with `MongoNotConnectedError`.
- **How To Do It Right:**
  - Cache the in-flight connection promise on `globalThis`, tune serverless options (`maxPoolSize: 10`, `serverSelectionTimeoutMS: 5000`), remove top-level `await connectDB()`, and register one global Express middleware:
    ```ts
    app.use(async (_req, _res, next) => {
      try {
        await connectDB();
        next();
      } catch (err) {
        next(err);
      }
    });
    ```

---

## 4. High-Severity (P1) Findings — Summary & Fixes

| ID | Side | Issue & Evidence | How To Do It Right |
| :--- | :--- | :--- | :--- |
| **P1-1** | Both | **Spoofable & Hardcoded Staff Attribution:** [FeeCollectionModal.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/components/vouchers/FeeCollectionModal.tsx#L15-L20) lets anyone pick Principal/IT Auditor from a dropdown; 40+ backend lines hardcode `"Miss Hina"` / `"USR-102"`; [ReceiptSlipModal.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/components/vouchers/ReceiptSlipModal.tsx#L30-L39) fabricates `"Miss Hina"` and `"10:15:30"` if fields are missing. | Derive `operatorId` and `operatorName` strictly from the authenticated server session; render `"—"` instead of fabricated names/times on receipts. |
| **P1-2** | Backend | **Unescaped Regex ReDoS & Filter Overwrite:** [audit.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/audit.service.ts#L100-L123) passes raw `operator` and `q` into `new RegExp(...)` (even though `escapeRegex` exists) and overwrites `filter.$or` when both are provided. | Always wrap query strings in `escapeRegex()`, cap length at 100 chars, validate `billing_month` with `/^\d{4}-(0[1-9]|1[0-2])$/`, and combine `$or` clauses using `$and`. |
| **P1-3** | Backend | **Mass Assignment & Missing Validation:** `req.body` is passed directly into `$set` on student, fee, and teacher updates (missing `runValidators: true` on teacher updates), allowing overwrite of immutable `gr_number`/`teacher_id` and crashing with HTTP `500` on missing/wrong-type JSON bodies. | Validate all inputs with Zod schemas, explicitly whitelist updatable fields, make `gr_number`/`teacher_id` immutable on update, and add a global Express JSON error handler that never leaks raw `error.message`. |
| **P1-4** | Backend | **Unique `gr_number` Case-Sensitivity & Mutable Key:** `"GR-101"` and `"gr-101"` coexist as separate students ([student.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/student.service.ts#L109)), and editing `gr_number` orphans all vouchers, payments, and attendance rows. | Normalize `gr_number` via `.trim().toUpperCase()`, block `gr_number` edits (or run transactional cascade update), and return HTTP `409` on duplicate conflicts. |
| **P1-5** | Backend | **Audit Trail Un-Awaited (Dropped on Serverless), Mutable & Misleading Fallbacks:** Fire-and-forget `recordAuditEvent(...).catch(() => {})` gets frozen/dropped by Vercel serverless; `AuditLog` has no immutability hooks or hash chain; empty filtered queries trigger unrelated payment/voucher synthesis ([audit.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/audit.service.ts#L189-L299)). | `await` audit inserts (inside financial transactions where applicable), add append-only hooks + SHA-256 hash chain (`seq`, `prev_hash`, `entry_hash`), and only run synthesis when `estimatedDocumentCount() === 0`. |
| **P1-6** | Backend | **Missing Cascade & Deletion Protection:** Deleting students/teachers orphans vouchers, salaries, and attendance; `deleteVoucherById` / `batchDeleteVouchers` hard-delete **`Paid`** vouchers while leaving `FeePayment` receipts behind; attendance endpoints upsert `"Unknown Student"` / `"Unknown Teacher"` for invalid IDs. | Block hard deletion of entities with financial records (use `"Left"` / `"Voided"` status); validate `gr_number` and `teacher_id` existence before marking attendance. |
| **P1-7** | Backend | **N+1 Queries Inside Loops & Unbounded Queries:** Batch voucher, student, fee, teacher, salary, and attendance loops execute 1–3 sequential DB queries per row; `audit.service.ts:476` loads entire collections into memory; several endpoints lack upper bounds on `?limit=` (memory DoS) and `fetchAuditStats` runs 18 parallel queries. | Pre-fetch lookup sets with `$in`, use `bulkWrite`/`insertMany`, enforce `limit = Math.min(100, Math.max(1, parseInt(l, 10) || 20))`, and move summaries/verifications into MongoDB `$facet`/`$group` aggregations. |
| **P1-8** | Backend | **Timezone/Date Drift & Ignored `billingMonth` Filter:** Mixing UTC `toISOString()` dates with local `toTimeString()` times causes 1-day splits between 00:00–04:59 PKT; `to_date` excludes the final day (`00:00:00Z`); `fetchReceipts` ([voucher.service.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/services/voucher.service.ts#L881-L918)) ignores `billingMonth`. | Format all business dates in explicit `Asia/Karachi` IANA timezone while storing UTC `Date`s; normalize `to_date` to `23:59:59.999Z`; store/filter `billing_month` on `FeePayment`. |
| **P1-9** | Frontend | **CSV Formula Injection & `#`-Truncation Across All 5 CSV Exports:** [teachers/page.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/app/teachers/page.tsx#L184-L234), [audit/page.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/app/audit/page.tsx#L189-L241), [FinancialLedgerTab.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/components/accounts/FinancialLedgerTab.tsx#L23-L61), and both attendance modals use `encodeURI("data:text/csv...")` without neutralizing `=,+,-,@`. Any `#` (like `GR #1001`) truncates the exported file! | Create a single `exportCsv()` helper that prefixes cells matching `/^[=+\-@\t\r]/` with `'`, escapes quotes, and downloads via `Blob` + `URL.createObjectURL()`. |
| **P1-10** | Frontend | **`excelParser.ts` & `formatters.ts` Data Corruption:** Excel dates shift backward 1 day in PKT; `DD/MM/YYYY` swaps month/day or crashes `StudentDatabaseView.tsx:425`; `"Ashiana"` / `"Dar-ul-Kafala"` misclassify as `"Regular"` and get billed; typo/blank attendance statuses coerce to `"Present"`; no intra-file duplicate GR detection; `joining_date` is dropped on teacher import. | Use timezone-safe date parsing (`YYYY-MM-DD` & `DD/MM/YYYY`), map `"ashiana"` / `"darulkafala"` to `"Orphanage"`, reject negative amounts and invalid statuses as row errors, detect intra-file duplicate GRs, and include `joining_date` in teacher batch payloads. |
| **P1-11** | Frontend | **Broken Pagination/Filtering/Exports/Print-All:** [StudentDatabaseView.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/components/student-upload/StudentDatabaseView.tsx#L56-L66) filters class/category only on the current 5–10 row page; "Print All" ([vouchers/page.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/app/vouchers/page.tsx#L213-L219)) and all table exports only process the current 5–10 rows! | Pass `class_name` and `student_type` to the existing backend query params; fetch the complete filtered dataset for "Print All" and exports. |
| **P1-12** | Frontend | **Broken Excel Multi-Sheet Switching, Unthrottled Search Races & Missing `res.ok` Checks:** [students/upload/page.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/app/students/upload/page.tsx#L252-L254) discards the workbook so changing sheets still uploads Sheet 1; search inputs fire on every keystroke with no debounce or `AbortController`; API helpers omit `res.ok` checks and `encodeURIComponent()`; [students/page.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/app/students/page.tsx#L44-L56) triggers fetches inside a `setPageSize` updater. | Keep workbook in `useRef` and re-parse on sheet change; centralize `apiFetch` with `res.ok`, safe JSON parsing, `encodeURIComponent`, and `AbortSignal`; debounce search (300ms); move fetches out of `setState` updaters into `useEffect`. |
| **P1-13** | Frontend | **Vulnerable `xlsx@0.18.5`, Missing Security Headers & Ledger Cash-Flow Mismatch:** `xlsx@0.18.5` has unpatched Prototype Pollution & ReDoS CVEs; [next.config.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/next.config.ts#L1-L7) sets no security headers; [FinancialLedgerTab.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/components/accounts/FinancialLedgerTab.tsx#L127-L128) hardcodes `PKR 0` for `otherIncome` instead of rendering `overview?.incomes.otherIncome`. | Migrate to `exceljs` or SheetJS `0.20.x` with 5 MB upload cap; add CSP/HSTS/X-Frame-Options/nosniff headers in `next.config.ts`; display `formatPkr(overview?.incomes.otherIncome)` in `FinancialLedgerTab`. |

---

## 5. Medium & Low (P2 / P3) Findings — Architecture, Code Quality & UX

1. **148 Compiled `.js`/`.d.ts`/`.map` Files Committed in Backend Git:** [tsconfig.json](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/tsconfig.json#L5-L6) comments out `rootDir`/`outDir`, `npm run dev` runs stale `index.js`, unused deps (`bcrypt`, `cookie-parser`, `socket.io`) and mismatched `@types/mongoose@^5.11.96` (with `mongoose@^9.12.2`) pollute [package.json](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/Abdullah-Haroon-School/package.json#L16-L35).
   - **Fix:** Move source into `src/`, compile to gitignored `dist/`, remove the 148 compiled files from Git, prune unused/mismatched packages, replace `body-parser` with `express.json({ limit: "2mb" })`, and use `tsx watch`.
2. **Stale Modal, Selection & Attendance State:** `selectedIds` persists across page/tab changes (risking accidental deletion of invisible rows); `FeeCollectionModal` retains previous student's `notes`; `ExpensesManagementTab` sends stale `paidAmount` when switching `Partial` -> `Pending`; `TeacherModal` defaults `designation` to `"Teacher"` (not in `<select>` options); hardcoded class lists drift across pages.
   - **Fix:** Clear `selectedIds` on filter/page/tab change, reset modal state on open/close, derive attendance summaries via `useMemo`, and populate class/designation dropdowns dynamically from the backend.
3. **100% Client-Side Pages & Missing Error Boundaries:** Zero `error.tsx`, `global-error.tsx`, `loading.tsx`, or `not-found.tsx` files in `app/`; `isTeacherLoading` and `isStudentLoading` in [attendance/page.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/app/attendance/page.tsx#L64) are never passed to sheet components (flashing empty states while loading); `feeStats` is fetched on [page.tsx](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/app/page.tsx#L35) and never rendered.
   - **Fix:** Add Next.js error/loading boundaries, pass loading props into attendance sheets, remove unused `feeStats` fetch (or display a Class Fee Structures module card), and align Next.js 16 `proxy.ts` + Turbopack/Webpack build scripts.
4. **Sequential Row-by-Row Excel Uploads (N+1 HTTP):** Student and fee uploaders send 1 HTTP request per row (`80–100ms` delay) even though backend endpoints accept arrays.
   - **Fix:** Chunk uploads into batches of 25–50 rows and add unmount cancellation cleanup.
5. **44 Blocking Native `alert()`/`confirm()`/`prompt()` Calls & Accessibility Gaps:** Hover-only desktop dropdowns in `Navbar.tsx` break keyboard/touch access; modals lack `role="dialog"`, `aria-modal`, and Escape handling; `StudentLedgerModal` tables lack horizontal scroll on mobile and style `"Exempt"` in red (`bg-rose-100`).
   - **Fix:** Introduce a Toast system + reusable accessible `<Modal>` and `<ConfirmActionModal>` (with typed confirmation for batch deletes/reversals), make navbar dropdowns click/keyboard-accessible, and wrap ledger tables in `overflow-x-auto`.
6. **Dead Code & Duplicate Routes:** Unused [dataApiHandling.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/controllers/api/dataApiHandling.ts#L1-L19), unused [auth/check/route.ts](file:///d:/Ecosystem%20-%20Abdullah%20Haroon/Abdullah-Haroon-Ecosystem/abdullah-haroon-school-frontend/app/api/auth/check/route.ts#L1-L18), duplicate legacy upload routes (`/upload`, `/fee-upload`), duplicate backend routes in `data.route.ts`, undefined Tailwind classes (`animate-fadeIn`, `animate-in`), and empty `Readme.md` files.

---

## 6. Recommended Phased Execution Roadmap

### Phase 1 — Stop the Bleeding (Security & Financial Integrity)
- [ ] Add Next.js BFF proxy (`app/api/proxy/[...path]/route.ts`) + Express JWT/RBAC auth middleware + strict CORS + Helmet + rate limiting.
- [ ] Remove `DEFAULT_SECRET_CODE`, replace static SHA-256 cookie with signed per-user sessions, remove hardcoded/spoofable operator identities, fix login `from` Open Redirect/XSS, and replace `document.write()` in Salary Slip printing.
- [ ] Fix `parseNumber()` (`"Rs. 1,500"` -> `1500`), exponential arrears compounding, `reverseFeeCollection` (transaction + reset fields + void `FeePayment` + `success: true`), and negative/overpayment guards.
- [ ] Fix Orphanage `updateStudentById` bypass, `EditStudentModal`/`ManualStudentForm` exemption leaks, `base_fee` override discount loophole, and `currentSeq++` Orphanage skip burn.
- [ ] Implement MongoDB atomic `Counter` collection (`VCH`, `REC`, `SAL`, `EXP`, `TCH`) to eliminate races and `#1001` crashes, plus global `connectDB()` Express middleware.

### Phase 2 — Data Integrity, Audit Hardening & Correctness
- [ ] Fix `verifyIntegrityCheck()` (group by `YYYYMM`), `await` audit writes, add append-only hash chain, and wire truthful integrity status into `AuditIntegrityModal` and dashboard.
- [ ] Add Zod validation & field whitelisting across all Express controllers, escape all regex queries, block hard-deletion of paid records / students with financial history, and fix `fetchReceipts` `billingMonth` filter + `Asia/Karachi` timezone handling.
- [ ] Fix `excelParser.ts` / `formatters.ts` (date shift, `DD/MM/YYYY`, Ashiana/Dar-ul-Kafala aliases, strict status validation, intra-file duplicate GR check, teacher `joining_date`) and fix multi-sheet Excel switching.
- [ ] Replace all 5 CSV exports with a formula-safe Blob exporter and upgrade away from `xlsx@0.18.5`.

### Phase 3 — Performance, Pagination & Reliability
- [ ] Refactor N+1 backend loops to `$in` pre-fetches + `bulkWrite`, add strict pagination bounds, and consolidate stats queries with `$facet`.
- [ ] Centralize frontend `apiFetch` (`res.ok`, `encodeURIComponent`, `AbortSignal`), add search debouncing, move `StudentDatabaseView` filtering server-side, fix Print All / Exports to include all filtered records, and batch Excel uploads in chunks of 25–50.
- [ ] Add `error.tsx`, `loading.tsx`, and `not-found.tsx` boundaries, fix `setPageSize` side effect, and reset stale modal/selection states.

### Phase 4 — Codebase Hygiene & UX Polish
- [ ] Configure backend `src/` -> `dist/` build, remove 148 compiled files from Git, prune unused/mismatched packages, and standardize HTTP status codes.
- [ ] Replace 44 native `alert`/`confirm`/`prompt` calls with Toast + `ConfirmActionModal`, make Navbar dropdowns and modals keyboard-accessible, and clean up dead files/routes.
