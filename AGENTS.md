# Project Guidelines & Rules: Abdullah Haroon School Ecosystem

## 🚨 Critical Rule: Production Database & Sample Data Policy

### 1. Zero-Sample-Data Policy in Production Database
- **Active Production Environment**: This project is in active use and stores real, official school student records, class fee structures, and billing vouchers in MongoDB.
- **Strict Prohibition**: Under no circumstances should sample, dummy, mock, or placeholder records be left in the database.

### 2. Strict API Testing Protocol (Immediate Cleanup)
- **Prefer Non-Mutating Testing**: All routine verifications, builds, and sanity checks must be done using compile-time type checks (`tsc`), Next.js static builds (`next build`), and read-only `GET` probes.
- **Mandatory Immediate Cleanup**: If creating a record is strictly necessary to verify an API endpoint:
  1. The record must use an explicit testing identifier (e.g., `gr_number: "TEST_TEMP_9999"`).
  2. The test must **immediately** execute the corresponding `DELETE` endpoint in the exact same execution step to completely purge the record from MongoDB.
  3. Verify that the record is completely deleted before ending the turn.
  4. Never leave any test record in the database.

### 3. Core Business & Architecture Rules
- **Unique GR Number**: Every admitted student must have a unique, system-enforced `gr_number`.
- **No Discounts Policy**: No manual discount percentages or concessions are permitted in UI or schema.
- **Orphanage Student Rule**: If `student_type === "Orphanage"`, `fee_exempt` must strictly be `true`, and all fee fields (`base_fee`, `arrears_amount`, `late_fee_applied`, `late_fee_amount`) must permanently be `0` with voucher status `Exempt`.
- **Tamper-Proof Sequential Numbers**: Vouchers must follow `VCH-YYYYMM-XXX` and Receipts must follow `REC-YYYYMM-XXX`.

---

## 📝 Mandatory PHR (Prompt History Record) System

### 4. Every Action Must Be Recorded in `PHR/`
- **Central Location**: All engineering actions, code edits, file creations/deletions, refactors, bug fixes, audits, architectural decisions, and configuration changes MUST be recorded in the base project directory under `PHR/`.
- **Strict Sequential Naming**: Create every record in `PHR/records/` using sequential zero-padded IDs: `PHR-NNNN-<kebab-case-slug>.prompt.md` (e.g., `PHR-0001-create-phr-record-system.prompt.md`). Never reuse, overwrite, or renumber existing PHR IDs.
- **How to Create a PHR**:
  1. Run the helper script from the base project directory:
     ```bash
     node PHR/scripts/create-phr.mjs --title "<Concise Title>" --stage <stage> --scope <scope> --actor "<Agent Name>" --prompt "<Verbatim User Prompt>"
     ```
     *(Or manually copy `PHR/TEMPLATE.md`, assign the next sequential ID, and append a row to `PHR/INDEX.md`.)*
  2. Complete all sections of the generated record: verbatim **User Prompt**, **Action Summary**, **Detailed Actions Taken**, **Files Affected** (plus YAML frontmatter arrays), **Verification & Checks** (including Production DB Hygiene confirmation), and **Outcome & Follow-ups**.
  3. Verify the entry is appended to `PHR/INDEX.md` before finishing the turn.
- **Allowed Stages**: `spec`, `plan`, `tasks`, `implementation`, `refactor`, `bugfix`, `audit`, `docs`, `ops`, `general`.
- **Allowed Scopes**: `ecosystem`, `school-backend`, `school-frontend`, `college`, `orphanage`, `infra`.
- **Security & Privacy**: Never write secrets, `.env` values, secret login codes, tokens, or sensitive student PII into PHR records.
- **Completion Gate**: A task is NOT considered complete until its PHR record is created, populated with accurate details, and indexed in `PHR/INDEX.md`.

