# School Audit System Review and FAQ

**Review date:** 2026-12-09  
**Scope:** School backend audit model/service/routes, shared API authentication, frontend proxy/page/components, and audit-event call sites.  
**Method:** Read-only source review. No production API calls, database access, or application-data changes were made.

## Executive summary

The software has a useful audit foundation: authenticated read endpoints, event records for many financial and school-administration operations, paginated filtering, operator attribution, and a voucher/receipt numbering check. It also stores SHA-256 chain fields and blocks several Mongoose mutation methods.

However, the current “tamper-free” result is **not a verification of the audit log or its hash chain**. It only checks sequence continuity and duplicate identifiers for vouchers and receipts. Other important weaknesses include audit writes that can fail without affecting the business operation, partial event coverage, limited immutability enforcement, and audit data being available to any signed-in portal session rather than a dedicated auditor role. Treat the current integrity status as a **voucher/receipt numbering check**, not as proof that the audit trail or all school records are untampered.

## Findings and recommendations

### A-01 — Integrity status overstates what is verified — High

`verifyIntegrityCheck()` reads voucher and receipt identifiers and checks duplicate IDs and gaps grouped by month. It does **not** recompute or validate `AuditLog.seq`, `prev_hash`, or `entry_hash`, compare log hashes, detect deleted audit rows, or verify the stored event fields. The frontend nevertheless presents “ZERO TAMPERING DETECTED” / “Tamper-Free” when this numbering check passes. The checker also skips identifiers that do not match its expected pattern, so malformed identifiers can be absent from the result without making it fail.

**Recommendation:** Rename the current check and UI to “Voucher/receipt sequence check” and reserve “tamper-free” for a verifier that checks every audit-chain link and required event field, reports malformed/missing records, and distinguishes “verified,” “failed,” and “not verifiable.”

Evidence: [audit.service.ts](../../Abdullah-Haroon-School/services/audit.service.ts#L343), [AuditIntegrityModal.tsx](../../abdullah-haroon-school-frontend/components/audit/AuditIntegrityModal.tsx#L90), [audit.model.ts](../../Abdullah-Haroon-School/models/audit.model.ts#L119).

### A-02 — Hash-chain creation is race-prone and hashes only part of an event — High

`recordAuditEvent()` allocates the next sequence and reads the previous hash concurrently, then saves the new document without a transaction or serialized chain writer. Concurrent events can therefore select the same predecessor or be saved in an order that does not match the predecessor lookup. The hash payload excludes fields such as description, severity, student identity, and `details`, so those values would not be covered even if hash verification were added.

**Recommendation:** Serialize chain append operations or use a transaction/atomic chain-head update, define a canonical complete payload, and verify sequence plus predecessor/hash consistency. Include migration handling for existing logs without hashes.

Evidence: [audit.service.ts](../../Abdullah-Haroon-School/services/audit.service.ts#L54).

### A-03 — Audit-write failure can leave a completed business action without a log — High

`recordAuditEvent()` catches storage errors, logs to the server console, and returns `null`. Several mutation call sites do not await it; even awaited callers do not check for `null`. Thus a student, fee, voucher, attendance, or other operation can succeed while its corresponding audit event is absent, with no error returned to the user.

**Recommendation:** Decide explicitly which events are mandatory. For critical financial/lifecycle changes, write the event in the same transaction as the business mutation or use a durable outbox and alert on failure. For non-critical events, expose monitoring and reconciliation rather than silently presenting the log as complete.

Evidence: [audit.service.ts](../../Abdullah-Haroon-School/services/audit.service.ts#L102), [student.service.ts](../../Abdullah-Haroon-School/services/student.service.ts#L144), [attendance.service.ts](../../Abdullah-Haroon-School/services/attendance.service.ts#L85), [fee.service.ts](../../Abdullah-Haroon-School/services/fee.service.ts#L94).

### A-04 — Audit records are not restricted to an auditor role — High

The frontend requires a valid signed-in session and the backend API requires its shared server credential, but the inspected proxy and audit routes do not apply a separate audit-reader permission. Any portal session accepted by the proxy can request the audit endpoints, which return student identifiers/names and financial/operator information. The audit page is intentionally omitted from the navigation, but remains reachable by directly visiting `/audit`.

**Recommendation:** Preserve direct URL access if desired, but enforce server-side roles/permissions on the audit API and page. Apply least-privilege access and log/alert on audit exports and integrity-check requests.

Evidence: [proxy route](../../abdullah-haroon-school-frontend/app/api/proxy/%5B...path%5D/route.ts#L38), [audit routes](../../Abdullah-Haroon-School/routes/audit.route.ts#L10), [frontend middleware](../../abdullah-haroon-school-frontend/middleware.ts#L10), [PHR-0002](../records/PHR-0002-hide-audit-page-from-portal-ui.prompt.md).

### A-05 — Mongoose immutability hooks cover only selected operations — Medium

The audit schema blocks `updateOne`, `updateMany`, `findOneAndUpdate`, `deleteOne`, `deleteMany`, and `findOneAndDelete`. The inspected schema does not install equivalent guards for every mutation path, including document `save`, replacement operations, bulk operations, or direct database access. These hooks are useful application safeguards, but do not establish database-enforced immutability.

**Recommendation:** Make audit storage append-only at the database/credential layer, use a write-only ingestion identity and read-only audit identity, restrict administrative database access, and test all supported Mongoose mutation paths.

Evidence: [audit.model.ts](../../Abdullah-Haroon-School/models/audit.model.ts#L143).

### A-06 — Sequence check is incomplete and potentially expensive — Medium

The checker loads every voucher and receipt identifier into application memory. It accepts a broad numeric suffix (`\d+`), skips non-matching identifiers, checks numbering gaps from `#1`, and does not distinguish an unexplained gap from a deletion that the system itself allowed. This full-collection scan will become increasingly expensive as records grow.

**Recommendation:** Validate identifier formats explicitly, report malformed records, reconcile gaps against immutable deletion/reversal events, and move large checks to a bounded/streamed or indexed verification process with timeouts and progress.

Evidence: [audit.service.ts](../../Abdullah-Haroon-School/services/audit.service.ts#L311), [voucher service](../../Abdullah-Haroon-School/services/voucher.service.ts#L824).

### A-07 — UI can make API failures look like an empty audit result — Medium

The audit API client converts request failures into `success: false` responses with empty arrays or `null` values. The page then clears the table or leaves the integrity result unset, without showing the returned failure message. A connection/authentication failure can therefore look like “No Audit Records Found” or “Ready for Verification.”

**Recommendation:** Display distinct loading, empty, unauthorized, and error states; offer retry; and never equate a failed request with a successful empty result.

Evidence: [auditApi.ts](../../abdullah-haroon-school-frontend/services/api/auditApi.ts#L47), [audit page](../../abdullah-haroon-school-frontend/app/audit/page.tsx#L116).

### A-08 — Event coverage is broad but not a complete security/audit trail — Medium

Source call sites record many student, teacher, attendance, fee-structure, voucher/payment, payroll, and expense actions. The inspected call sites do not show logging for sign-in failures, authorization denials, audit-page reads, exports/prints, integrity-check executions, or general configuration changes. Not every read or every state transition is necessarily represented, and some tracked actions are batch-level summaries rather than one event per affected record.

**Recommendation:** Publish an event-coverage matrix mapping each sensitive operation to its event, required fields, and failure behavior. Add security/access and report-export events where they are required by the school’s policy.

Evidence: [service call sites](../../Abdullah-Haroon-School/services), [audit routes](../../Abdullah-Haroon-School/routes/audit.route.ts#L10).

### A-09 — Export and print operate on the currently loaded page, not all filtered records — Medium

The export handler maps the page’s current `logs` array, while the API is paginated. Printing uses the same rendered page. A user can select filters and export/print without realizing that only the current page is included, even though the UI reports a larger filtered total.

**Recommendation:** Label the action “Export/print current page,” or implement a server-side filtered export with explicit limits, audit the export, and indicate the number of records included.

Evidence: [audit page](../../abdullah-haroon-school-frontend/app/audit/page.tsx#L214), [audit service pagination](../../Abdullah-Haroon-School/services/audit.service.ts#L123).

### A-10 — Summary statistics have naming/coverage mismatches — Medium

`totalFinancialVolume` combines collected fee payments, paid salaries, and paid expenses, while the UI labels this number “Audited Collections.” Staff/operator summaries are derived from fee payments only, but the summary card’s wording can be read as a complete staff financial attribution. These figures are useful aggregates but should not be treated as audit-log counts or a complete ledger reconciliation.

**Recommendation:** Align labels and types with their definitions (for example, separate fee collections, salary disbursement, and paid expenses), and show source, status, and date scope for each total.

Evidence: [audit stats](../../Abdullah-Haroon-School/services/audit.service.ts#L487), [stats UI](../../abdullah-haroon-school-frontend/components/audit/AuditStatsCards.tsx#L93).

### A-11 — Legacy payment synthesis is a narrow compatibility fallback — Low

Legacy payment rows are synthesized as audit entries only when the `audit_logs` collection is completely empty and the request has no filters. The synthesized rows are not persisted, are payment-only, and do not provide equivalent coverage to stored audit events.

**Recommendation:** Treat this as a temporary display fallback; document it, test filtered behavior, and use an explicit migration/backfill process if historical audit coverage is required.

Evidence: [audit.service.ts](../../Abdullah-Haroon-School/services/audit.service.ts#L231).

### A-12 — Integrity-check timestamp contract does not match the frontend — Low

The backend returns the check time as `checkedAt`, while the frontend type and integrity modal read `timestamp`. As a result, the check timestamp can render as “Invalid Date” even when a result was returned successfully.

**Recommendation:** Use one shared response field name (`checkedAt` or `timestamp`) across backend, frontend type, and UI, and add a focused API-shape test.

Evidence: [audit.service.ts](../../Abdullah-Haroon-School/services/audit.service.ts#L378), [audit types](../../abdullah-haroon-school-frontend/types/audit.ts#L90), [integrity modal](../../abdullah-haroon-school-frontend/components/audit/AuditIntegrityModal.tsx#L99).

## Comprehensive FAQ

These answers describe the code as inspected on the review date. “Should” answers are recommendations, not claims that the current application already behaves that way.

### Purpose, access, and scope

1. **What is the audit system for?**  
   It stores activity records for selected school operations and exposes log search, summary statistics, and a voucher/receipt numbering check.

2. **Where are audit events stored?**  
   In MongoDB collection `audit_logs`, using the `AuditLog` model.

3. **Can I see the audit page in the portal menu?**  
   No. The page was intentionally removed from navigation; it remains reachable by manually opening `/audit`.

4. **Is `/audit` public?**  
   No. The frontend middleware requires a valid signed-in session. The audit API requests also pass through a session-checked frontend proxy and a backend shared-secret check.

5. **Is there a separate auditor-only permission?**  
   No such role check appears in the inspected audit routes or proxy. Access is gated by a valid portal session, not a dedicated audit permission.

6. **Does a valid login guarantee that audit data is complete?**  
   No. Access control does not guarantee that every operation generated an event or that every stored event is intact.

### Events and recorded data

7. **What kinds of actions are recorded?**  
   The inspected service call sites cover student admission/import/update/status/deletion; teacher create/import/update/status/deletion; teacher and student attendance; fee-structure changes; voucher generation/deletion; fee collection/reversal; payroll generation/salary disbursement; and expense operations.

8. **Does the system record every action a user takes?**  
   No. The current implementation is a set of event call sites, not a universal database change stream. Reads, sign-in failures, permission denials, exports, and other actions are not shown as logged in the inspected call sites.

9. **Are batch operations recorded one row per item?**  
   Not consistently. Several batch operations create one summary audit event for the batch, so the exact per-record history depends on the specific operation.

10. **Which operator is shown on an event?**  
    The frontend proxy forwards the verified session’s operator ID and name to the backend. The backend also has generic system defaults when operator data is absent.

11. **Can operator attribution be assumed to be complete and verified?**  
    No. It is session-derived in the standard proxy path, but missing values can fall back to generic defaults; the event coverage and write reliability limitations still apply.

12. **What timestamp does the audit trail use?**  
    It stores `created_date` and `created_time` generated in Asia/Karachi, plus Mongoose’s `createdAt` timestamp.

### Integrity and immutability

13. **What does “Verify Sequential Integrity” check today?**  
    It checks for duplicate and missing sequence numbers in voucher and receipt IDs, grouped by the `YYYYMM` prefix.

14. **Does a green “Tamper-Free” result prove the audit records were not changed?**  
    No. The current check does not verify audit-log hashes or detect changed/deleted audit rows. Treat the result only as a voucher/receipt numbering check.

15. **Does the system create a hash chain?**  
    It writes a sequence, previous-hash, and SHA-256 entry-hash field for new audit events. The inspected code does not perform a verification of that chain.

16. **Are all fields of an audit entry protected by the hash?**  
    No. The hash payload omits fields including description, severity, student fields, and `details`.

17. **Can simultaneous events affect the hash chain?**  
    Potentially. Sequence allocation and previous-hash lookup occur concurrently, and the append is not serialized in the inspected implementation.

18. **Are audit logs immutable?**  
    Some Mongoose update/delete methods are blocked. That is not comprehensive or database-enforced immutability; unguarded mutation paths and direct database access remain concerns.

19. **What does a sequence gap mean?**  
    It means the checker found a missing number in an ID group. It does not by itself prove tampering; deletions, migration history, malformed IDs, or other causes need investigation.

20. **Why might a bad identifier not appear in the integrity findings?**  
    Identifiers that do not match the checker’s regular expression are skipped rather than reported as malformed.

21. **Does the check include all historical vouchers and receipts?**  
    It reads every voucher and receipt ID in the collections, without a date-range filter. This may become costly as collections grow.

### Search, exports, and statistics

22. **What filters are available?**  
    Category, action, operator, free-text search, date range, and pagination.

23. **What does free-text search cover?**  
    Entity ID, student GR/name, description, and operator name/ID. It is not a general search of every stored field.

24. **How many audit rows are returned per request?**  
    The backend defaults to 10 and caps the requested page size at 100; the frontend uses 5 on mobile and 10 otherwise.

25. **Does Export CSV include all matching pages?**  
    No. It exports the currently loaded page’s rows, not every filtered result.

26. **Does Print Report include every matching page?**  
    No. It prints the currently rendered page. Check the page and included row count before relying on the printout.

27. **What is included in “Audited Collections” on the stats card?**  
    The displayed total currently combines fee collections, salaries paid, and paid expenses, so the label is broader than fee collections.

28. **Does the operator breakdown include payroll and expenses?**  
    The inspected summary is derived from fee payment records; it should not be assumed to include all staff-related financial activity.

29. **Why can the audit list show old payments when no audit rows exist?**  
    If the audit collection is completely empty and no filters are active, the service can synthesize a display-only list from legacy fee payments. This does not create stored audit records.

### Errors and operational use

30. **What happens if writing an audit event fails?**  
    The logging function writes an error to the server console and returns `null`. Several callers do not wait for or inspect that result, so the underlying operation may still succeed without a log.

31. **Can an API failure look like there are no audit logs?**  
    Yes. The frontend client returns empty fallback data on request errors, and the page does not clearly distinguish all failure states from an empty result.

32. **Does a failed integrity request show an explicit error?**  
    The API client returns a failure result, but the page does not consistently surface that message; the status may remain unset.

33. **Why might the integrity report show “Invalid Date”?**  
    The backend returns `checkedAt`, but the frontend currently reads `timestamp`; those response names do not match.

34. **What is the safest way to use the current integrity result?**  
    Read it as a voucher/receipt sequence diagnostic only. Review any gaps/duplicates against source records and deletion/reversal history; do not treat it as an overall tamper attestation.

35. **Should audit or integrity testing use production records?**  
    Routine verification should remain read-only. This review used static source inspection only and made no production database/API calls or mutations.

36. **What should be fixed first?**  
    First, correct the UI’s integrity claims and add real hash-chain verification; then make critical audit writes durable, enforce role-based access, and improve explicit error handling. Follow with event-coverage, immutability, export, and statistics improvements.

## Verification and limits

- Reviewed the audit model, service, controller, routes, backend middleware, event call sites, frontend proxy, page, API client, and related presentation components.
- Confirmed that backend API middleware applies rate limiting, shared-secret authentication, and database connection handling to `/api/*`.
- Confirmed no application source files were changed and no production database or API access occurred.
- This is a source review, not a live-data reconciliation, penetration test, or verification of actual production configuration and database permissions.
