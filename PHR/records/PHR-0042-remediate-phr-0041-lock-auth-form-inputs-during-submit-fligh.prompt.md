---
id: PHR-0042
title: "Remediate PHR-0041 Lock Auth Form Inputs During Submit Flight Complete Reduced Motion Guards and Add ARIA Mode State"
stage: bugfix
scope: school-frontend
date: 2026-12-29
timestamp: 2026-12-29T17:59:00+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "abdullah-haroon-school-frontend/tests/login-auth-ui.test.mjs"
  - "PHR/records/PHR-0042-remediate-phr-0041-lock-auth-form-inputs-during-submit-fligh.prompt.md"
files_modified:
  - "abdullah-haroon-school-frontend/app/login/page.tsx"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "node abdullah-haroon-school-frontend/tests/login-auth-ui.test.mjs"
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "npm run lint --prefix \"abdullah-haroon-school-frontend\" -- app/login/page.tsx components/auth/InteractiveButterfly.tsx"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "git status --short"
  - "node PHR/scripts/create-phr.mjs --title \"Remediate PHR-0041 Lock Auth Form Inputs During Submit Flight Complete Reduced Motion Guards and Add ARIA Mode State\" --stage bugfix --scope school-frontend --actor \"Antigravity\" --tags \"auth,login,signup,accessibility,reduced-motion,tests\" --prompt \"read phr 0041 -> yes\""
tags: ["auth", "login", "signup", "accessibility", "reduced-motion", "tests"]
---

# PHR-0042: Remediate PHR-0041 Lock Auth Form Inputs During Submit Flight Complete Reduced Motion Guards and Add ARIA Mode State

## User Prompt

> read phr 0041 -> yes

---

## Action Summary

Remediated all three findings from **PHR-0041** (`Audit PHR-0040 Sign-In and Sign-Up Redesign`) in `abdullah-haroon-school-frontend`:

1. **Eliminated Stale Submitted-Value Window During Butterfly Flight (Medium)**: Wrapped both the Email Verification form and the Sign-In / Sign-Up form in `<fieldset disabled={isBusy} aria-busy={isBusy}>`, added `readOnly={isBusy}` to all six `<input>` fields, guarded every `onChange` handler with `if (isBusy) return;`, and disabled secondary in-form controls (password visibility toggle, resend, back-to-sign-in, verify-your-account) while `isBusy` (`loading || redirecting || flyingSubmit`) is active. Displayed values and submitted snapshots can no longer diverge.
2. **Completed `prefers-reduced-motion` Coverage (Low)**: Scoped all Tailwind `animate-pulse` and `animate-spin` indicators with `motion-safe:` + `motion-reduce:animate-none` and added `motion-reduce:transition-none` / `motion-reduce:transform-none` across the segmented mode pill, inputs, and buttons.
3. **Exposed Programmatic Selected Mode & Alert Semantics (Low)**: Added `role="group" aria-label="Authentication mode"` to the Sign-In / Sign-Up switcher, `aria-pressed={mode === "login"}` / `aria-pressed={mode === "signup"}` with clear `focus-visible` rings on both mode buttons, and `role="alert" aria-live="assertive"` / `role="status" aria-live="polite"` on the error, pending-approval, and success banners.
4. **Added Persistent Automated Regression Test**: Created `abdullah-haroon-school-frontend/tests/login-auth-ui.test.mjs` verifying the input-lock invariants, reduced-motion utility guards, and ARIA semantics without touching any database or live endpoint.

---

## Detailed Actions Taken

1. **Locked Form Inputs & Secondary Controls During Submit Flight (`abdullah-haroon-school-frontend/app/login/page.tsx`)**:
   - Wrapped the `verify` form and the `login`/`signup` form in `<fieldset disabled={isBusy} aria-busy={isBusy}>`.
   - Added `readOnly={isBusy}` and `if (isBusy) return;` guards to all 6 `<input>` controls (`verify-email`, `otp-code`, `name`, `email`, `password`, `confirmPassword`).
   - Disabled the password show/hide button, `Verify Your Account` button, `Resend` button, and `Back to Sign In` button whenever `isBusy` is true.
2. **Completed Reduced-Motion Overrides (`abdullah-haroon-school-frontend/app/login/page.tsx`)**:
   - Updated skeleton loaders, status dots, and submit spinners from bare `animate-pulse` / `animate-spin` to `motion-safe:animate-pulse motion-reduce:animate-none` and `motion-safe:animate-spin motion-reduce:animate-none`.
   - Added `motion-reduce:transition-none` (and `motion-reduce:transform-none` on button presses) to the segmented switcher pill, mode buttons, inputs, password strength bars, and submit buttons.
3. **Added ARIA Semantics (`abdullah-haroon-school-frontend/app/login/page.tsx`)**:
   - Added `role="group" aria-label="Authentication mode"` to the Sign-In / Sign-Up switcher container and `aria-pressed={mode === "login"}` / `aria-pressed={mode === "signup"}` with `focus-visible` focus rings on the buttons.
   - Added `role="alert" aria-live="assertive"` on the error alert and `role="status" aria-live="polite"` on the pending-approval and success banners.
4. **Created Focused Regression Suite (`abdullah-haroon-school-frontend/tests/login-auth-ui.test.mjs`)**:
   - Asserted `<fieldset disabled={isBusy}>`, `readOnly={isBusy}` + `if (isBusy) return;` on every `<input>`, zero unguarded `animate-pulse` / `animate-spin` utilities, `motion-reduce:transition-none` on the segmented pill, and required `role`/`aria-pressed`/`aria-live` attributes.
5. **Verified Cleanly**:
   - Ran `node abdullah-haroon-school-frontend/tests/login-auth-ui.test.mjs`, `tsc --noEmit`, `eslint`, and `next build --webpack`.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `abdullah-haroon-school-frontend/app/login/page.tsx` | Modified | Locked form inputs via `<fieldset disabled={isBusy}>` + `readOnly={isBusy}` + `onChange` guards during flight/submit, added full `motion-safe:`/`motion-reduce:` coverage, and added `role="group"` / `aria-pressed` / `aria-live` semantics. |
| `abdullah-haroon-school-frontend/tests/login-auth-ui.test.mjs` | Created | Zero-DB automated regression test verifying input-lock, reduced-motion, and ARIA invariants on `/login`. |
| `PHR/records/PHR-0042-remediate-phr-0041-lock-auth-form-inputs-during-submit-fligh.prompt.md` | Created | Recorded PHR-0042 remediation details and verification outputs. |
| `PHR/INDEX.md` | Modified | Appended index row for `PHR-0042`. |

---

## Verification & Checks

- **Typecheck / Build**:
  - `npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit` — exited `0` (zero TypeScript errors).
  - `npm run lint --prefix "abdullah-haroon-school-frontend" -- app/login/page.tsx components/auth/InteractiveButterfly.tsx` — exited `0` (zero ESLint warnings/errors).
  - `npm run build --prefix "abdullah-haroon-school-frontend"` — exited `0` (`next build --webpack`, compiled and prerendered `25/25` routes cleanly).
- **Commands / Probes**:
  - `node abdullah-haroon-school-frontend/tests/login-auth-ui.test.mjs` — exited `0` (`ALL_LOGIN_AUTH_UI_TESTS_PASSED`).
  - `git status --short` — confirmed exact changed/added files.
- **Production DB Hygiene**: Confirmed **zero** database connections, **zero** production MongoDB mutations, and **zero** sample/test records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed — all three PHR-0041 audit findings (mid-flight input locking, complete reduced-motion coverage, and ARIA selected-mode/live-region semantics) are resolved, tested, and verified.
- **Risks / Notes**: None.
- **Follow-ups**: None required.
