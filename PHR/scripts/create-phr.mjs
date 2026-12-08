#!/usr/bin/env node
/**
 * PHR (Prompt History Record) Creator CLI
 * Zero-dependency Node.js script to create sequential PHR records and update PHR/INDEX.md.
 *
 * Usage:
 *   node PHR/scripts/create-phr.mjs --title "Action title" --stage implementation --scope ecosystem --prompt "Verbatim prompt"
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PHR_ROOT = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(PHR_ROOT, "..");
const RECORDS_DIR = path.join(PHR_ROOT, "records");
const INDEX_PATH = path.join(PHR_ROOT, "INDEX.md");

const VALID_STAGES = new Set([
  "spec",
  "plan",
  "tasks",
  "implementation",
  "refactor",
  "bugfix",
  "audit",
  "docs",
  "ops",
  "general",
]);

const VALID_SCOPES = new Set([
  "ecosystem",
  "school-backend",
  "school-frontend",
  "college",
  "orphanage",
  "infra",
]);

const VALID_STATUSES = new Set([
  "completed",
  "in-progress",
  "blocked",
  "reverted",
]);

function printUsage() {
  console.log(`Usage:
  node PHR/scripts/create-phr.mjs --title "<title>" [options]

Options:
  --title <text>     Required. Concise action title.
  --stage <value>    Stage (${[...VALID_STAGES].join(" | ")}). Default: general
  --scope <value>    Scope (${[...VALID_SCOPES].join(" | ")}). Default: ecosystem
  --actor <text>     Actor/agent name. Default: AI Agent
  --status <value>   Status (${[...VALID_STATUSES].join(" | ")}). Default: completed
  --prompt <text>    Exact verbatim user prompt. Default: ""
  --slug <text>      Custom kebab-case filename slug. Default: derived from title
  --tags <csv>       Comma-separated tags (e.g., phr,governance,docs)
  --dry-run          Print planned ID, file path, and index entry without writing files
  --help             Show this help message`);
}

function parseArgs(argv) {
  const args = {
    title: "",
    stage: "general",
    scope: "ecosystem",
    actor: "AI Agent",
    status: "completed",
    prompt: "",
    slug: "",
    tags: [],
    dryRun: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--help" || token === "-h") {
      args.help = true;
      continue;
    }
    if (token === "--dry-run") {
      args.dryRun = true;
      continue;
    }

    const next = argv[i + 1];
    if (!token.startsWith("--")) {
      throw new Error(`Unexpected positional argument: ${token}`);
    }
    if (next === undefined || next.startsWith("--")) {
      throw new Error(`Missing value for flag: ${token}`);
    }

    switch (token) {
      case "--title":
        args.title = next.trim();
        break;
      case "--stage":
        args.stage = next.trim().toLowerCase();
        break;
      case "--scope":
        args.scope = next.trim().toLowerCase();
        break;
      case "--actor":
        args.actor = next.trim();
        break;
      case "--status":
        args.status = next.trim().toLowerCase();
        break;
      case "--prompt":
        args.prompt = next;
        break;
      case "--slug":
        args.slug = next.trim();
        break;
      case "--tags":
        args.tags = next
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
        break;
      default:
        throw new Error(`Unknown flag: ${token}`);
    }
    i += 1;
  }

  return args;
}

function slugify(input) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "record";
}

function getLocalIsoTimestamp(dateObj = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const year = dateObj.getFullYear();
  const month = pad(dateObj.getMonth() + 1);
  const day = pad(dateObj.getDate());
  const hours = pad(dateObj.getHours());
  const minutes = pad(dateObj.getMinutes());
  const seconds = pad(dateObj.getSeconds());

  const offsetMinutes = -dateObj.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absOffset = Math.abs(offsetMinutes);
  const offsetHours = pad(Math.floor(absOffset / 60));
  const offsetMins = pad(absOffset % 60);

  return {
    date: `${year}-${month}-${day}`,
    timestamp: `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${sign}${offsetHours}:${offsetMins}`,
  };
}

function getGitBranch() {
  try {
    const branch = execSync("git branch --show-current", {
      cwd: REPO_ROOT,
      stdio: ["ignore", "pipe", "ignore"],
      encoding: "utf8",
    }).trim();
    return branch || "detached";
  } catch {
    return "unknown";
  }
}

function getNextId() {
  if (!fs.existsSync(RECORDS_DIR)) {
    return 1;
  }
  const files = fs.readdirSync(RECORDS_DIR);
  let maxId = 0;
  for (const file of files) {
    const match = /^PHR-(\d{4})-.*\.prompt\.md$/i.exec(file);
    if (match) {
      const num = Number.parseInt(match[1], 10);
      if (num > maxId) {
        maxId = num;
      }
    }
  }
  return maxId + 1;
}

function yamlQuote(value) {
  return JSON.stringify(String(value));
}

function escapeTableCell(value) {
  return String(value).replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

function formatBlockquote(text) {
  const cleaned = text && text.trim().length > 0 ? text.trim() : "<Paste exact verbatim user prompt here>";
  return cleaned
    .split(/\r?\n/)
    .map((line) => `> ${line}`)
    .join("\n");
}

function buildRecordContent({ id, title, stage, scope, date, timestamp, branch, actor, status, tags, prompt }) {
  const tagsYaml = tags.length > 0 ? `[${tags.map(yamlQuote).join(", ")}]` : "[]";

  return `---
id: ${id}
title: ${yamlQuote(title)}
stage: ${stage}
scope: ${scope}
date: ${date}
timestamp: ${timestamp}
branch: ${branch}
actor: ${yamlQuote(actor)}
status: ${status}
files_created: []
files_modified: []
files_deleted: []
commands_run: []
tags: ${tagsYaml}
---

# ${id}: ${title}

## User Prompt

${formatBlockquote(prompt)}

---

## Action Summary

<Summarize what was requested, what actions were performed, and the final result.>

---

## Detailed Actions Taken

1. <Step 1>

---

## Files Affected

| File Path | Action | Summary |
| :--- | :--- | :--- |
| \`<path>\` | Created / Modified / Deleted | <Summary> |

---

## Verification & Checks

- **Typecheck / Build**: N/A
- **Commands / Probes**: N/A
- **Production DB Hygiene**: Confirmed no production database mutations or sample records introduced.

---

## Outcome & Follow-ups

- **Outcome**: ${status}
- **Risks / Notes**: None
- **Follow-ups**: None
`;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    printUsage();
    process.exit(1);
  }

  if (args.help) {
    printUsage();
    process.exit(0);
  }

  if (!args.title) {
    console.error("Error: --title is required.");
    printUsage();
    process.exit(1);
  }
  if (!VALID_STAGES.has(args.stage)) {
    console.error(`Error: Invalid --stage "${args.stage}". Allowed: ${[...VALID_STAGES].join(", ")}`);
    process.exit(1);
  }
  if (!VALID_SCOPES.has(args.scope)) {
    console.error(`Error: Invalid --scope "${args.scope}". Allowed: ${[...VALID_SCOPES].join(", ")}`);
    process.exit(1);
  }
  if (!VALID_STATUSES.has(args.status)) {
    console.error(`Error: Invalid --status "${args.status}". Allowed: ${[...VALID_STATUSES].join(", ")}`);
    process.exit(1);
  }

  const nextNum = getNextId();
  const id = `PHR-${String(nextNum).padStart(4, "0")}`;
  const slug = slugify(args.slug || args.title);
  const fileName = `${id}-${slug}.prompt.md`;
  const recordPath = path.join(RECORDS_DIR, fileName);
  const relRecordLink = `./records/${fileName}`;
  const { date, timestamp } = getLocalIsoTimestamp();
  const branch = getGitBranch();

  const indexRow = `| ${id} | ${date} | ${args.stage} | ${args.scope} | ${escapeTableCell(args.title)} | ${args.status} | [${fileName}](${relRecordLink}) |`;

  if (args.dryRun) {
    console.log(
      JSON.stringify(
        {
          id,
          date,
          timestamp,
          branch,
          filePath: path.relative(REPO_ROOT, recordPath).replace(/\\/g, "/"),
          indexRow,
        },
        null,
        2
      )
    );
    return;
  }

  fs.mkdirSync(RECORDS_DIR, { recursive: true });
  if (fs.existsSync(recordPath)) {
    console.error(`Error: PHR file already exists: ${recordPath}`);
    process.exit(1);
  }

  const content = buildRecordContent({
    id,
    title: args.title,
    stage: args.stage,
    scope: args.scope,
    date,
    timestamp,
    branch,
    actor: args.actor,
    status: args.status,
    tags: args.tags,
    prompt: args.prompt,
  });

  fs.writeFileSync(recordPath, content, "utf8");

  if (!fs.existsSync(INDEX_PATH)) {
    const header = `# Prompt History Record (PHR) Master Index

Chronological ledger of every action recorded in the **Abdullah Haroon School Ecosystem** repository.

> **Convention**: New entries are appended at the bottom in ascending sequential order (\`PHR-0001\`, \`PHR-0002\`, ...). Never delete or renumber historical records.

| ID | Date | Stage | Scope | Title | Status | Record |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
`;
    fs.writeFileSync(INDEX_PATH, header, "utf8");
  }

  const existingIndex = fs.readFileSync(INDEX_PATH, "utf8");
  const separator = existingIndex.endsWith("\n") ? "" : "\n";
  fs.writeFileSync(INDEX_PATH, `${existingIndex}${separator}${indexRow}\n`, "utf8");

  console.log(`Created ${id}: ${path.relative(REPO_ROOT, recordPath).replace(/\\/g, "/")}`);
  console.log(`Indexed in PHR/INDEX.md`);
}

main();
