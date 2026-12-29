---
id: PHR-0040
title: "Redesign Sign-In and Sign-Up UI with Fast Responsive Layout and Interactive Perched Butterfly Animation"
stage: implementation
scope: school-frontend
date: 2026-12-29
timestamp: 2026-12-29T17:47:20+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "abdullah-haroon-school-frontend/components/auth/InteractiveButterfly.tsx"
  - "PHR/records/PHR-0040-redesign-sign-in-and-sign-up-ui-with-fast-responsive-layout-.prompt.md"
files_modified:
  - "abdullah-haroon-school-frontend/app/globals.css"
  - "abdullah-haroon-school-frontend/app/login/page.tsx"
  - "PHR/INDEX.md"
files_deleted: []
commands_run:
  - "npx tsc -p \"abdullah-haroon-school-frontend/tsconfig.json\" --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "git status --short"
  - "node PHR/scripts/create-phr.mjs --title \"Redesign Sign-In and Sign-Up UI with Fast Responsive Layout and Interactive Perched Butterfly Animation\" --stage implementation --scope school-frontend --actor \"Antigravity\" --tags \"ui,auth,login,signup,animation,butterfly\" --prompt \"update signin and signup page UI to look attractive, look faster, create butterfly on top of the signin and signup page when user click the signin page button or signup page button the butterfly fly and sit on that button than after button click.\""
tags: ["ui", "auth", "login", "signup", "animation", "butterfly"]
---

# PHR-0040: Redesign Sign-In and Sign-Up UI with Fast Responsive Layout and Interactive Perched Butterfly Animation

## User Prompt

> update signin and signup page UI to look attractive, look faster, create butterfly on top of the signin and signup page when user click the signin page button or signup page button the butterfly fly and sit on that button than after button click.

---

## Action Summary

Redesigned the Sign-In and Sign-Up experience (`/login`) in `abdullah-haroon-school-frontend` to look modern, institutional, and ultra-responsive, featuring a custom GPU-accelerated vector butterfly that perches on top of the authentication card and flies along a curved arc to sit directly on the clicked **Sign In**, **Sign Up**, or primary action submit button right before executing that button's action. All existing authentication flows (6-digit 1-minute email OTP verification, conditional `Verify Your Account` button for unverified accounts only, mandatory administrator approval 3-step banner, and role-based post-login redirects) were preserved intact.

---

## Detailed Actions Taken

1. **Added Lightweight CSS Keyframes (`abdullah-haroon-school-frontend/app/globals.css`)**:
   - Defined GPU-composited left/right wing-flap animations for both perched breathing (`2.4s`) and rapid flight (`0.14s`), sparkle flight trail fades, landing ripple rings, crisp panel reveal transitions (`180ms`), and `@media (prefers-reduced-motion: reduce)` fallbacks.
2. **Created Interactive Vector Butterfly Component (`abdullah-haroon-school-frontend/components/auth/InteractiveButterfly.tsx`)**:
   - Built a zero-dependency custom SVG butterfly styled in Lady Nusrat Haroon School's emerald, teal, indigo, and gold palette with hinged left/right wings, altitude drop shadow, sparkle trail dots, and landing ripple effect.
   - Implemented `flyTo(anchor, onLand)` using a smooth `requestAnimationFrame` quadratic Bézier curve (~270–430ms) with tangent-based flight heading that blends naturally into a cozy perched tilt on the target button's top rim, then triggers `onLand()` right after landing (~75ms tactile beat).
   - Attached a `ResizeObserver` and resize listener scoped to the auth card container so the perched butterfly remains locked accurately to its anchor even as card height changes or the viewport scrolls/resizes.
3. **Redesigned Sign-In, Sign-Up & Email Verification Page (`abdullah-haroon-school-frontend/app/login/page.tsx`)**:
   - Created a fast, pure-CSS radial mesh backdrop and a responsive two-column layout (dark emerald-slate institutional showcase rail on desktop + centered glassmorphic auth card with top `LNH Access` perch crest).
   - Added an instant skeleton `Suspense` fallback (`AuthFormSkeleton`) to eliminate layout shift on initial load and tightened post-login redirect delay from `300ms` to `120ms`.
   - Upgraded the `Sign In` / `Sign Up` switcher with a smooth GPU-translated active pill indicator and wired both mode switch buttons and the primary submit button (`Sign In` / `Create Account` / `Verify Email Address`) to fly the butterfly onto the clicked button, pulse a tactile landing glow, and then execute the mode switch or form submission.
   - Enhanced form inputs with crisp inline SVG icons, clean eye/eye-off password visibility icons, a real-time 4-segment password strength indicator, and live password confirmation match feedback on Sign Up.
   - Preserved 100% of existing auth logic: email verification OTP countdown, conditional `Verify Your Account` button strictly for unverified Sign-In attempts, mandatory admin approval 3-step banner, and role-based routing.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `abdullah-haroon-school-frontend/app/globals.css` | Modified | Added GPU-composited butterfly wingbeat, sparkle trail, landing ripple, panel reveal, and reduced-motion CSS rules. |
| `abdullah-haroon-school-frontend/components/auth/InteractiveButterfly.tsx` | Created | Custom animated SVG butterfly component with quadratic Bézier flight, sparkle trail, landing ripple, ResizeObserver tracking, and post-landing callback execution. |
| `abdullah-haroon-school-frontend/app/login/page.tsx` | Modified | Redesigned Sign-In / Sign-Up / Verify UI with desktop showcase panel, instant skeleton fallback, sliding tab switcher, inline icons, password strength & match meters, and interactive butterfly flight-before-click wiring. |
| `PHR/records/PHR-0040-redesign-sign-in-and-sign-up-ui-with-fast-responsive-layout-.prompt.md` | Created | Recorded PHR-0040 implementation details and verification results. |
| `PHR/INDEX.md` | Modified | Appended index row for `PHR-0040`. |

---

## Verification & Checks

- **Typecheck / Build**:
  - `npx tsc -p "abdullah-haroon-school-frontend/tsconfig.json" --noEmit` — exited `0` (zero TypeScript errors).
  - `npm run build --prefix "abdullah-haroon-school-frontend"` — exited `0` (`next build --webpack`, compiled and prerendered `25/25` routes cleanly).
- **Commands / Probes**:
  - `git status --short` — verified exact frontend files created and modified.
- **Production DB Hygiene**: Confirmed **zero** database connections, **zero** production MongoDB mutations, and **zero** sample/test records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed — Sign-In and Sign-Up page UI redesigned with zero extra npm dependencies, snappy perceived performance, and the interactive butterfly flight-and-perch choreography on button clicks.
- **Risks / Notes**: None — respects `prefers-reduced-motion` and preserves every existing authentication, OTP verification, and administrator approval gate invariant.
- **Follow-ups**: None required; deploy or preview `/login` in the browser to experience the animation live.
