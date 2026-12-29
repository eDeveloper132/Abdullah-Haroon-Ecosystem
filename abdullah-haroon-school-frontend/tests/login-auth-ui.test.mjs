import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, "..");

const loginPageSource = fs.readFileSync(
  path.join(frontendRoot, "app", "login", "page.tsx"),
  "utf8"
);
const butterflySource = fs.readFileSync(
  path.join(frontendRoot, "components", "auth", "InteractiveButterfly.tsx"),
  "utf8"
);
const globalsCssSource = fs.readFileSync(
  path.join(frontendRoot, "app", "globals.css"),
  "utf8"
);

// 1. Medium PHR-0041 fix: form fields must be locked during butterfly submit flight & loading (isBusy)
{
  assert.match(
    loginPageSource,
    /const isBusy = loading \|\| redirecting \|\| flyingSubmit;/,
    "isBusy must cover loading, redirecting, and flyingSubmit"
  );

  const fieldsetMatches = loginPageSource.match(/<fieldset[\s\S]*?disabled=\{isBusy\}/g) || [];
  assert.equal(
    fieldsetMatches.length,
    2,
    "Both verify and login/signup forms must wrap controls in <fieldset disabled={isBusy}>"
  );

  const inputBlocks = loginPageSource.match(/<input[\s\S]*?\/>/g) || [];
  assert.ok(inputBlocks.length >= 6, "Expected all 6 auth inputs (verify-email, otp-code, name, email, password, confirmPassword)");
  for (const inputBlock of inputBlocks) {
    assert.match(
      inputBlock,
      /readOnly=\{isBusy\}/,
      `Every auth <input> must set readOnly={isBusy} to prevent mid-flight mutation: ${inputBlock.slice(0, 80)}`
    );
    assert.match(
      inputBlock,
      /if \(isBusy\) return;/,
      `Every auth <input> onChange handler must guard against isBusy: ${inputBlock.slice(0, 80)}`
    );
  }
}

// 2. Low PHR-0041 fix: complete prefers-reduced-motion coverage across Tailwind utility animations/transitions
{
  // No bare `animate-pulse` or `animate-spin` without motion-safe/motion-reduce guard
  const pulseTokens = loginPageSource.match(/(?:motion-safe:)?animate-pulse/g) || [];
  assert.ok(pulseTokens.length >= 4, "Expected guarded pulse animations in login page");
  for (const token of pulseTokens) {
    assert.equal(
      token,
      "motion-safe:animate-pulse",
      "Every animate-pulse utility must be prefixed with motion-safe:"
    );
  }

  const spinTokens = loginPageSource.match(/(?:motion-safe:)?animate-spin/g) || [];
  assert.ok(spinTokens.length >= 2, "Expected guarded spin animations on submit buttons");
  for (const token of spinTokens) {
    assert.equal(
      token,
      "motion-safe:animate-spin",
      "Every animate-spin utility must be prefixed with motion-safe:"
    );
  }

  assert.match(
    loginPageSource,
    /transition-transform duration-200 ease-out motion-reduce:transition-none/,
    "Segmented mode pill transition must disable under prefers-reduced-motion"
  );
  assert.match(
    butterflySource,
    /prefers-reduced-motion: reduce/,
    "InteractiveButterfly must honor prefers-reduced-motion"
  );
  assert.match(
    globalsCssSource,
    /@media \(prefers-reduced-motion: reduce\)/,
    "globals.css must disable custom butterfly/panel animations under prefers-reduced-motion"
  );
}

// 3. Low PHR-0041 fix: selected auth mode must be programmatically exposed to assistive technology
{
  assert.match(
    loginPageSource,
    /role="group"\s+aria-label="Authentication mode"/,
    "Mode switcher container must expose semantic group label"
  );
  assert.match(
    loginPageSource,
    /aria-pressed=\{mode === "login"\}/,
    "Sign In toggle button must expose aria-pressed state"
  );
  assert.match(
    loginPageSource,
    /aria-pressed=\{mode === "signup"\}/,
    "Sign Up toggle button must expose aria-pressed state"
  );
  assert.match(
    loginPageSource,
    /role="alert"\s+aria-live="assertive"/,
    "Error banner must expose assertive alert semantics"
  );
  assert.match(
    loginPageSource,
    /role="status"\s+aria-live="polite"/,
    "Status banners must expose polite live region semantics"
  );
}

console.log("ALL_LOGIN_AUTH_UI_TESTS_PASSED");
