# PHR (Prompt History Record) System

This directory is the official **Prompt History Record (PHR)** system for the **Abdullah Haroon School Ecosystem**. Every user request, engineering action, architectural decision, bug fix, configuration change, and verification performed in this repository is recorded here as an immutable, chronologically numbered audit record.

---

## Directory Structure

```text
PHR/
├── README.md                                  # System documentation and conventions
├── INDEX.md                                   # Master chronological table of all PHRs
├── TEMPLATE.md                                # Standard PHR document template
├── reports/
│   └── school-and-frontend-audit.md           # Persisted audit reports referenced by PHR records
├── scripts/
│   └── create-phr.mjs                         # Zero-dependency Node.js CLI to scaffold & index PHRs
└── records/
    └── PHR-0001-<slug>.prompt.md              # Sequential PHR records (PHR-0001, PHR-0002, ...)
```

---

## Naming Convention

Every PHR record lives in `PHR/records/` and follows a strict sequential naming scheme:

```text
PHR-<NNNN>-<kebab-case-slug>.prompt.md
```

- `<NNNN>`: Zero-padded 4-digit sequential number (`0001`, `0002`, ..., `9999`), strictly incrementing and never reused.
- `<kebab-case-slug>`: Concise lowercase hyphen-separated summary of the action (e.g., `create-phr-record-system`, `fix-voucher-late-fee-calc`).

---

## Metadata Reference

| Field | Allowed Values / Format |
| :--- | :--- |
| `id` | `PHR-0001`, `PHR-0002`, ... |
| `title` | Human-readable title of the action |
| `stage` | `spec` \| `plan` \| `tasks` \| `implementation` \| `refactor` \| `bugfix` \| `audit` \| `docs` \| `ops` \| `general` |
| `scope` | `ecosystem` \| `school-backend` \| `school-frontend` \| `college` \| `orphanage` \| `infra` |
| `date` | `YYYY-MM-DD` |
| `timestamp` | ISO-8601 timestamp with timezone offset |
| `branch` | Active Git branch at execution time |
| `actor` | Agent / model / developer name |
| `status` | `completed` \| `in-progress` \| `blocked` \| `reverted` |

---

## Recording Rules (Mandatory)

1. **Every Action Recorded (Explicit CLI Gate)**: Any turn that creates, edits, deletes, configures, builds, audits, or makes an engineering decision must explicitly invoke `node PHR/scripts/create-phr.mjs` (or create a matching PHR record) before the turn completes, as mandated by `AGENTS.md` and `GEMINI.md` (this is an explicit CLI/process gate, not a Git hook).
2. **Verbatim User Prompt**: Always capture the full, exact user request in the `## User Prompt` section without paraphrasing or truncating.
3. **Complete Action Log**: List all created/modified/deleted files, commands executed, and verification checks performed.
4. **Update Master Index**: Every new PHR file must have a corresponding row appended to [`PHR/INDEX.md`](./INDEX.md).
5. **No Secrets or PII**: Never record `.env` values, passwords, secret login codes, API tokens, or private student personal data inside PHR files.
6. **Database Hygiene Check**: Confirm compliance with the **Zero-Sample-Data Policy** in `AGENTS.md` / `GEMINI.md` whenever database or API endpoints are touched.

---

## Using the CLI Helper

Use the built-in Node.js helper script from the base project directory to scaffold a new PHR file and automatically register it in `PHR/INDEX.md`:

```bash
node PHR/scripts/create-phr.mjs \
  --title "Short descriptive title" \
  --stage implementation \
  --scope school-frontend \
  --actor "AI Agent" \
  --prompt "Exact verbatim user prompt"
```

### Supported Flags

| Flag | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `--title` | Yes | — | Short descriptive title for the PHR |
| `--stage` | No | `general` | Workflow stage (`spec`, `plan`, `tasks`, `implementation`, `refactor`, `bugfix`, `audit`, `docs`, `ops`, `general`) |
| `--scope` | No | `ecosystem` | Affected ecosystem module (`ecosystem`, `school-backend`, `school-frontend`, `college`, `orphanage`, `infra`) |
| `--actor` | No | `AI Agent` | Name of the agent or developer executing the action |
| `--status` | No | `completed` | Record status (`completed`, `in-progress`, `blocked`, `reverted`) |
| `--prompt` | No | `""` | Exact verbatim user prompt (can also be filled directly in the generated file) |
| `--slug` | No | Derived from title | Custom kebab-case filename slug |
| `--tags` | No | `""` | Comma-separated tags (e.g., `auth,security,middleware`) |
| `--dry-run` | No | `false` | Print planned ID, path, and index entry without writing files |
