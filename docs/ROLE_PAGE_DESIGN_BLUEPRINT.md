# Role-Based Page Design Blueprint & Clarifying Q&A
**Lady Nusrat Haroon School Management Portal**

> **Repository Canonical Document**: This blueprint is the authoritative role-access, privacy, and separation-of-duties specification for all pages and APIs across the Lady Nusrat Haroon School ecosystem (`admin`, `cashier`, `teacher`, `student`, and legacy `staff`). It incorporates all finalized decisions from **PHR-0027**, **PHR-0028**, **PHR-0029**, **PHR-0030**, and **PHR-0031**.

---

## 1. System-Wide Role Architecture & Landing Flow

```mermaid
flowchart LR
    Login["/login (Public Auth + 6-Digit 1-Min OTP)"] --> Check{"Live MongoDB Role Check"}
    Check -->|"admin"| AdminHome["/ (Executive Dashboard)"]
    Check -->|"cashier"| CashierHome["/vouchers (Billing & Collection Desk)"]
    Check -->|"teacher"| TeacherHome["/attendance (Student Roll Call)"]
    Check -->|"student"| StudentHome["/student-portal (Self-Service Portal)"]
    Check -->|"staff"| StaffHome["/students (Admissions & Roster)"]

    AdminHome --> AdminPages["All Pages + /admin/users + Direct /audit"]
    CashierHome --> CashierPages["/vouchers (Append-Only), /fees (Read-Only), /accounts (Operational), /students (Read-Only + Ledger)"]
    TeacherHome --> TeacherPages["/attendance (Students Tab), /students (Academic Roster Only — No Financials/Ledgers)"]
    StudentHome --> StudentPages["/student-portal (Bound GR Ledger + Voucher Print + Monthly Attendance + Fee Schedule)"]
    StaffHome --> StaffPages["/students, /students/upload, /attendance (No Ledgers/Billing)"]
```

### Role Personas & Core Mandate

| Role | Primary Responsibility | Default Landing Page | Navbar Pages Shown | Core Security Boundary |
| :--- | :--- | :--- | :--- | :--- |
| **Administrator (`admin`)** | Full school governance, financial oversight, HR/payroll approval, user management, and audit | `/` | Dashboard, Students (+ Upload), Fees (+ Upload), Vouchers, Faculty, Attendance, Accounts, Users *(Audit `/audit` hidden from Navbar per PHR-0002)* | Only role allowed to manage users, audit trail, HR registry, fee structure writes, voucher deletions, payment reversals, payroll generation, expense deletions, and executive cash flow |
| **Cashier (`cashier`)** | Fee voucher issuance, daily fee collection, official receipt printing, operational expense logging, and approved payroll disbursement | `/vouchers` | Vouchers, Fees (Read-Only), Accounts (Operational), Students (Read-Only + Ledger) | Append-only billing & operational disbursals; **cannot** edit/delete student records, edit fee structures, reverse payments, delete vouchers/expenses, generate payroll slips, or view net treasury surplus |
| **Teacher (`teacher`)** | Daily/monthly student attendance marking and academic classroom roster lookup | `/attendance` | Attendance (Students Tab), Students (Academic Roster Only) | Strictly academic scope: **zero** financial fields (`monthly_fee`, `student_type`, `fee_exempt` stripped server-side), **blocked** from student fee ledgers (`403`) & `/api/data/fee/*`, **blocked** from roster Excel export and faculty HR/attendance |
| **Student (`student`)** | Self-service check of personal fee statement, 3-part voucher print, monthly attendance summary, and official class tuition schedule | `/student-portal` | Student Portal | Bound 1-to-1 to a single `Active` GR number via MongoDB partial unique index `uniq_school_users_gr_number_normalized`; **cannot** access any other student or internal school page |
| **Staff (`staff`, Legacy)** | Front-office admissions data entry and daily dual attendance support | `/students` | Students (+ Upload), Attendance | Operational admissions + attendance only; **blocked** from student fee ledgers, `/api/data/fee/*`, billing, payroll, audit, and user admin |

---

## 2. Page-by-Page Role Design & "Who Sees What, and Why?"

### Page 1: `/login` — Authentication, Signup & Email Verification
- **Who can access**: Unauthenticated visitors (authenticated users redirect to their role's home route).
- **Content**: Branded Lady Nusrat Haroon School Sign-In, Sign-Up (always creates inactive `staff` with `email_verified: false`), 6-digit 1-minute expiring Email OTP verification, conditional **"Verify Your Account"** resend trigger (shown only when `EMAIL_NOT_VERIFIED`), and a 3-step **"Awaiting Administrator Approval"** status card after OTP verification.
- **Why**: Prevents self-assigned roles and enforces strict dual independent gates (`email_verified === true` via OTP only — immutable to Admin PATCH — PLUS `active === true` via Administrator approval).
- **Documented Initialization Exception**: Exclusively when the `school_users` collection is completely empty and claims the one-time `AUTH_BOOTSTRAP_ADMIN` counter lock, that single first administrator starts with `active: true` (still requiring 6-digit OTP email verification) because no prior administrator exists to approve it. Every subsequent signup strictly requires both OTP email verification and Administrator approval.

### Page 2: `/` — Executive Dashboard
- **Who can access**: **Admin only**.
- **Content**: School-wide KPIs (enrolled/active/left/exempt students, monthly fee collection vs. arrears, faculty headcount, net treasury balance) and quick-action navigation.
- **Why**: Aggregates sensitive cross-departmental revenue, payroll, and treasury surplus figures reserved for school leadership.

### Page 3: `/students` — Student Records Directory
- **Who can access**: **Admin**, **Staff**, **Cashier**, **Teacher** *(Blocked for `Student`)*.
- **Role-Differentiated Design (Enforced Server-Side & UI)**:
  - **Admin**: Full CRUD, Active/Left toggle, Fee Ledger, Category/Monthly Fee, Excel Export.
  - **Staff**: Full Admissions CRUD, Active/Left toggle, Excel Export; **NO** Fee Ledger (`403` server-side + hidden UI).
  - **Cashier**: Read-only roster + Fee Ledger (`StudentLedgerModal`); **NO** edit/delete/bulk actions, **NO** student master Excel export.
  - **Teacher**: Read-only **academic roster only** (`monthly_fee`, `student_type`, `fee_exempt`, and `feeExempt` KPI **stripped server-side** and hidden in UI/drawer; **NO** Fee Ledger (`403` server-side), **NO** Excel export).
- **Why**: Protects student dignity (no classroom welfare/fee labels), enforces separation of duties (Cashier cannot alter `Orphanage` fee-exemption status), and prevents roster exfiltration.

### Page 4: `/students/upload` & `/upload` — Student Admissions & Bulk Excel Import
- **Who can access**: **Admin**, **Staff** *(Blocked for `Cashier`, `Teacher`, `Student`)*.
- **Why**: Student master records directly control billing generation and attendance rosters.

### Page 5: `/fees` & `/fees/upload` (`/fee-upload`) — Class Fee Structures
- **Who can access**:
  - `/fees`: **Admin** (full CRUD) and **Cashier** (**read-only** billing reference; no upload CTA, checkboxes, edit, or delete).
  - `/fees/upload` & `/fee-upload`: **Admin only** (blocked for `Cashier`, `Teacher`, `Student`, `Staff`).
- **Why**: Institutional tuition policy belongs exclusively to leadership; Cashiers reference rates without modifying what parents owe.

### Page 6: `/vouchers` — Monthly Fee Vouchers, Collection Desk & Receipts
- **Who can access**: **Admin**, **Cashier** *(Blocked for `Teacher`, `Student`, `Staff`)*.
- **Role-Differentiated Design**:
  - **Admin**: Full billing desk including **Payment Reversals** (`POST /api/vouchers/reverse`) and **Voucher Delete / Batch Delete**.
  - **Cashier**: Append-only billing — generate monthly vouchers, issue single voucher, collect fees & print tamper-proof receipts (`REC-YYYYMM-XXX`), print 3-part strips, lookup ledgers; **blocked** from reversing payments or deleting vouchers (`403` server-side + hidden UI/drawer).
- **Why**: Prevents cash-skimming fraud where a collected payment is later reversed or deleted without administrative oversight.

### Page 7: `/teachers` — Faculty / Teacher HR Registry
- **Who can access**: **Admin only**.
- **Why**: Contains confidential HR contact details, employment records, and individual faculty salaries.

### Page 8: `/attendance` — Dual Attendance Portal
- **Who can access**: **Admin** (both tabs), **Staff** (both tabs), **Teacher** (**Student Attendance tab only**; Teacher Attendance tab hidden and `/api/attendance` blocked `403`).
- **Why**: Teachers mark student roll call without viewing or altering colleagues' faculty attendance/leave records.

### Page 9: `/accounts` — School Accounts (Salaries, Expenses & Cash Flow)
- **Who can access**: **Admin** (full executive treasury) and **Cashier** (operational disbursals & expense entry).
- **Role-Differentiated Design**:
  - **Admin**: Full overview including Total Incomes & Net Treasury Balance, Cash Flow & Statements tab, Generate Monthly Payroll (`POST /salaries/generate`), and Delete Expense (`DELETE /expenses/:id`).
  - **Cashier**: Operational dues overview (`netOperatingBalance` and executive `incomes` **redacted server-side**), disburse admin-approved salary slips, add & pay operational expenses; **blocked** from generating payroll, deleting expenses, and viewing Cash Flow & Statements.

### Page 10: `/student-portal` — Student Self-Service Portal
- **Who can access**: **Student** (locked strictly to their live MongoDB-bound `gr_number`) and **Admin** (explicitly labeled `"Administrator Preview"` for support).
- **Content**: Locked Assigned GR badge, **View My Fee Statement**, **Print Latest 3-Part Fee Voucher** (from bound ledger), **My Monthly Attendance Summary** (server-forced to `req.operator.gr_number`), and read-only **Official Class Fee Schedule**.

### Page 11: `/admin/users` — User Accounts, Approvals, Role Assignment & Student GR Binding
- **Who can access**: **Admin only** (verified live against MongoDB on every request; protected by serialized ACID transaction `AUTH_ADMIN_ACCESS_GUARD` so the final active verified admin can never be locked out).
- **Content**: Approve/deactivate pending signups, change roles, and bind `student` accounts 1-to-1 to verified `status: "Active"` student GR numbers.

### Page 12: `/audit` — System Audit Trail & Security Log
- **Who can access**: **Admin only** via direct URL `/audit` (hidden from Navbar & Footer per **PHR-0002**).
- **Content**: Immutable audit ledger including login/OTP events, lifecycle transitions, financial operations, user access changes, and `ACCESS_DENIED_ROLE` `403` security denials.

---

## 3. PHR-0028 Audit Resolution — All 22 Decisions Finalized

1. **Accounts Separation (Critical 1)**: Admin owns payroll generation, expense deletion, and executive Cash Flow / Net Treasury; Cashier performs operational expense logging, due payments, and approved payroll disbursement.
2. **Voucher Separation (Critical 2)**: Cashier has append-only billing (`generate`, `create-single`, `collect`, print); Admin exclusively holds `reverse`, `delete`, and `batch-delete`.
3. **Fee Structures (Critical 3)**: Read-only for Cashier; mutable exclusively by Admin.
4. **Student Binding (Critical 4)**: Strict 1-to-1 binding to an `Active` official student record backed by MongoDB partial unique index `uniq_school_users_gr_number_normalized`; unbound accounts remain safely locked (`gr_number: null`).
5. **Legacy `staff` Role (Critical 5)**: Retained as Front-Office Registrar / Clerk (admissions + dual attendance; zero financial ledgers or billing).
6. **Centralized RBAC Policy (Arch 1)**: Typed policy in `abdullah-haroon-school-frontend/utils/rbac.ts` mirrored symmetrically by Express router & controller guards.
7. **Server-Side Filtering First (Arch 2)**: Server enforces Student GR binding (ledger + attendance), strips Teacher financial/welfare fields (`monthly_fee`, `student_type`, `fee_exempt`, `feeExempt`), and redacts Cashier executive treasury fields.
8. **Admin Preview on `/student-portal` (Arch 3)**: Retained explicitly for `admin` troubleshooting only; completely isolated from `student` accounts at middleware, BFF, Express, and UI layers.
9. **Audit Visibility (Arch 4)**: Hidden from Navbar per PHR-0002; directly accessible only to `admin`.
10. **Live Session Revalidation (Arch 5)**: Every authenticated request revalidates `active`, `email_verified`, `role`, and `gr_number` from MongoDB, immediately clearing cookies on deactivation/unverification and syncing cookies on role changes.
11. **Teacher Sensitive Fields (Sec 1)**: `monthly_fee`, `student_type`, `fee_exempt`, `feeExempt`, and full student fee ledgers are blocked/stripped server-side for Teachers.
12. **Teacher Roster Scope (Sec 2)**: School-wide academic roster read-only for now (supports substitute class coverage; per-class scoping planned for Phase 2 once class-teacher assignments are modeled).
13. **Cashier Student Scope (Sec 3)**: Read-only student lookup + fee ledger; zero student master writes.
14. **Excel Export Governance (Sec 4)**: Disabled for Teachers and Cashiers on `/students`; disabled everywhere for Students; allowed for Cashiers on `/vouchers` and `/fees` reconciliation; allowed for Admin & Staff on `/students`.
15. **Student Print Scope (Sec 5)**: Bound personal fee statement & personal latest 3-part voucher strip only.
16. **Audit of Failed Authorizations (Sec 6)**: Express `requireRole` and `requireRoleByMethod` log `ACCESS_DENIED_ROLE` (`severity: "Warning"`) on every `403` denial.
17. **Vouchers Layout (Impl 1)**: Unified Billing Desk with role-gated actions.
18. **Accounts Layout (Impl 2)**: Unified tabbed Accounts page with role-gated tabs and actions.
19. **Student Portal Features (Impl 3)**: Bound Monthly Attendance Summary + Bound Latest 3-Part Voucher Print enabled now.
20. **Teacher Attendance Scope (Impl 4)**: Locked to Student Attendance tab (personal `teacher_id` binding planned for Phase 2).
21. **Desktop & Mobile Parity (Impl 5)**: Identical permissions enforced across desktop tables, `MobileTableDrawer` panels, pagination (`<= 10` desktop / `<= 5` mobile), and server APIs.
22. **Unauthorized Navigation UX (Impl 6)**: Unauthorized page routes redirect cleanly to `getRoleHomeRoute(role)`; unauthorized API calls return explicit HTTP `403` + audit event.

---

## 4. PHR-0030 Audit Decisions & Hardening Closure

1. **Teacher & Staff Fee Ledger + Shadow Fee Route Closure (Critical Fix)**:
   - Closed `GET /api/data/students/:id/ledger` for `teacher` and `staff` at **all 4 layers**: Next.js BFF (`utils/rbac.ts`), Express `/api/data` router guard (`index.ts`), Express route-level `requireRole("admin", "cashier", "student")` (`routes/data.route.ts`), and controller-level check (`data.controller.ts`).
   - Closed legacy `/api/data/fee/*` alias routes (`POST /fee/upload`, `DELETE /fee/:id` -> `admin` only; `GET /fee/list`, `GET /fee/stats` -> `admin` & `cashier` only; blocked for `teacher`, `staff`, `student`).
2. **Repository-Committed Blueprint (High Fix)**:
   - Stored this finalized specification directly in the repository at `docs/ROLE_PAGE_DESIGN_BLUEPRINT.md` for permanent version control and auditability.
3. **Reconciliation of `/student-portal` Admin Preview (High Note)**:
   - Confirmed as an intentional, Admin-only support mode (isolated by live DB role verification); `student` accounts have zero access to arbitrary GR lookups.
4. **Scoped Phase-2 Roadmap (Medium Items)**:
   - **Per-Class Teacher Assignment**: Keep school-wide student roll call for Phase 1 so substitute teachers are not blocked; add `assigned_classes: string[]` + `teacher_id` binding in Phase 2 for per-class attendance locking and teacher self-service payslips.
   - **Cashier Maker-Checker Approval Queue**: Phase 1 enforces strict boundary separation (Admin-only payroll generation, expense deletion, payment reversals, voucher deletion, fee-structure edits); an optional multi-stage expense/disbursal approval workflow is documented for Phase 2 if school leadership requires dual-signoff on routine vendor bills.
