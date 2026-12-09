---
id: PHR-0011
title: "Fix PWA Manifest Icons Middleware Bypass Service Worker and Layout Metadata"
stage: bugfix
scope: school-frontend
date: 2026-12-09
timestamp: 2026-12-09T15:20:00+05:00
branch: main
actor: "Antigravity"
status: completed
files_created:
  - "abdullah-haroon-school-frontend/public/sw.js"
  - "abdullah-haroon-school-frontend/components/common/PwaRegister.tsx"
  - "PHR/records/PHR-0011-fix-pwa-manifest-icons-middleware-bypass-service-worker-and-.prompt.md"
files_modified:
  - "PHR/INDEX.md"
  - "abdullah-haroon-school-frontend/public/manifest.json"
  - "abdullah-haroon-school-frontend/middleware.ts"
  - "abdullah-haroon-school-frontend/app/layout.tsx"
  - "abdullah-haroon-school-frontend/next.config.ts"
files_deleted:
  - "abdullah-haroon-school-frontend/app/manifest.ts"
commands_run:
  - "Remove-Item -Path \"abdullah-haroon-school-frontend/app/manifest.ts\" -Force"
  - "node -e \"...\" ; node --check abdullah-haroon-school-frontend/public/sw.js"
  - "npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit"
  - "npm run build --prefix \"abdullah-haroon-school-frontend\""
  - "node PHR/scripts/create-phr.mjs --title \"Fix PWA Manifest Icons Middleware Bypass Service Worker and Layout Metadata\" --stage bugfix --scope school-frontend --actor \"Antigravity\" --tags \"pwa,manifest,service-worker,school-frontend\" --prompt \"...\""
tags: ["pwa", "manifest", "service-worker", "school-frontend"]
---

# PHR-0011: Fix PWA Manifest Icons Middleware Bypass Service Worker and Layout Metadata

## User Prompt

> I added pwa builder manifest and logos so check it that I added correctly or not. / fix it

---

## Action Summary

Audited the user's PWABuilder manifest and icon setup in `abdullah-haroon-school-frontend`, identifying three critical blockers (empty `app/manifest.ts`, `public/manifest.json` referencing old `favicon.ico` with non-standard audit keys instead of `/icons/` PNGs, and `middleware.ts` redirecting `/manifest.json` to `/login`) plus missing service worker and iOS metadata. Fixed all issues by removing the empty `app/manifest.ts`, rewriting `public/manifest.json` to reference verified local PNG icons, allowing public access to `/manifest.json` and `/sw.js` in `middleware.ts`, adding a safe network-first service worker that strictly bypasses `/api/*`, and adding iOS/viewport/PWA metadata in `app/layout.tsx` and `next.config.ts`. Verified all icon paths, service worker syntax, TypeScript types, and Next.js production build.

---

## Detailed Actions Taken

1. Deleted the empty (0-byte) `abdullah-haroon-school-frontend/app/manifest.ts` file to avoid Next.js metadata route build failures and conflicts with `public/manifest.json`.
2. Rewrote `abdullah-haroon-school-frontend/public/manifest.json`:
   - Added `"id": "/"`, shortened `"short_name"` to `"LNH School"`, aligned `"theme_color"` and `"background_color"` to `"#327b76"`, and updated description.
   - Replaced old `favicon.ico` URLs and non-standard PWABuilder properties with 10 verified local PNG icon entries (`48x48`, `72x72`, `96x96`, `144x144`, `180x180`, `192x192` `any` + `maskable`, `512x512` `any` + `maskable`, `1024x1024`).
3. Updated `abdullah-haroon-school-frontend/middleware.ts` matcher to exclude `manifest.json` and `sw.js` from authentication redirects so browsers and PWABuilder can always fetch them.
4. Created `abdullah-haroon-school-frontend/public/sw.js` implementing a network-first service worker that never caches `/api/*` or authenticated HTML pages (serving a clean offline page on network failure and caching only public manifest/icon assets), and created `components/common/PwaRegister.tsx` to register it cleanly.
5. Updated `abdullah-haroon-school-frontend/next.config.ts` with `Cache-Control: no-cache, no-store, must-revalidate` for `/sw.js` and `Content-Type: application/manifest+json` for `/manifest.json`.
6. Updated `abdullah-haroon-school-frontend/app/layout.tsx` with `Viewport` (`themeColor: "#327b76"`), `icons` (`32x32`, `192x192`, `apple` `180x180`), `appleWebApp`, and `<PwaRegister />`.

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| `abdullah-haroon-school-frontend/app/manifest.ts` | Deleted | Removed empty 0-byte Next.js metadata route conflicting with `public/manifest.json`. |
| `abdullah-haroon-school-frontend/public/manifest.json` | Modified | Pointed `icons` to 10 verified local PNG icons (`any` + `maskable`), added `id`, shortened `short_name`, removed non-standard PWABuilder fields. |
| `abdullah-haroon-school-frontend/middleware.ts` | Modified | Excluded `manifest.json` and `sw.js` from auth redirect matcher. |
| `abdullah-haroon-school-frontend/public/sw.js` | Created | Added safe network-first service worker bypassing `/api/*` with offline fallback page. |
| `abdullah-haroon-school-frontend/components/common/PwaRegister.tsx` | Created | Client-side service worker registration component (`updateViaCache: "none"`). |
| `abdullah-haroon-school-frontend/next.config.ts` | Modified | Added explicit headers for `/sw.js` and `/manifest.json`. |
| `abdullah-haroon-school-frontend/app/layout.tsx` | Modified | Added `viewport.themeColor`, `icons` (browser + Apple touch icon), `appleWebApp`, and `<PwaRegister />`. |
| `PHR/records/PHR-0011-fix-pwa-manifest-icons-middleware-bypass-service-worker-and-.prompt.md` | Created | Recorded this engineering action per PHR governance policy. |
| `PHR/INDEX.md` | Modified | Appended PHR-0011 entry to the master PHR index. |

---

## Verification & Checks

- **Typecheck / Build**:
  - `npx tsc -p abdullah-haroon-school-frontend/tsconfig.json --noEmit` — passed with exit code `0` (0 errors).
  - `npm run build --prefix "abdullah-haroon-school-frontend"` — passed with exit code `0`; compiled cleanly and generated all 19/19 static pages.
- **Commands / Probes**:
  - Validated `public/manifest.json` JSON syntax and confirmed all 10 icon entries + `ios/32.png`, `ios/180.png`, and `sw.js` exist with non-zero bytes (`Missing files: 0`).
  - `node --check abdullah-haroon-school-frontend/public/sw.js` — passed with exit code `0`.
- **Production DB Hygiene**: Confirmed zero production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: completed
- **Risks / Notes**: `abdullah-haroon-school-frontend/app/favicon.ico` remains unchanged; modern browsers use the `<link rel="icon">` PNGs configured in `app/layout.tsx`, though replacing `app/favicon.ico` with a matching `.ico` file is optional for legacy browsers.
- **Follow-ups**: Deploy the updated frontend and re-scan the live URL on PWABuilder to confirm Manifest, Icons, and Service Worker checks all pass.
