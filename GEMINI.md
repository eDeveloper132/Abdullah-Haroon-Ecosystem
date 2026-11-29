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
