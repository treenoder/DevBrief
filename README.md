# DevBrief (`devbrief-mcp`)

[![npm version](https://img.shields.io/npm/v/devbrief-mcp.svg)](https://www.npmjs.com/package/devbrief-mcp)
[![GitHub](https://img.shields.io/badge/GitHub-treenoder%2FDevBrief-181717?logo=github)](https://github.com/treenoder/DevBrief)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/treenoder/DevBrief/blob/main/LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18.18-brightgreen.svg)](https://nodejs.org)

**Stop working blind with AI coding agents.**

`devbrief-mcp` is a **100% local, zero-LLM-key MCP workbench** controlled by external coding agents (like **Cursor**). Instead of dumping huge diffs and walls of text into a narrow chat sidebar, your agent drives a structured local Web UI across the three stages of every engineering task:

1. **Incremental Context Onboarding (Phase 0)** — 1-screen executive map with full-width service tags, zoomable AS-IS / TO-BE Mermaid diagrams, bite-sized walkthrough steps written like onboarding a beginner (cause → effect), inline clickable glossary terms, **Blast Radius & Invariants** (including human-added invariants), and Open Questions before writing a single line of code.
2. **Decision-First Code Review** — Changes grouped by behavioral impact & risk (`contract`, `database`, `business_logic`, `agent_decision`, `new_stack_bridge`) with boilerplate collapsed and 1-click bulk-approvable. Includes **Stack Bridge** callouts (e.g., translating C# / EF Core idioms into Python / SQLAlchemy mental models), focused diff copy, and `cursor://file/...` deep links.
3. **Regression Control & Evidence Pack** — Verification matrix covering both new requirements and Blast Radius regression checks, with Before/After browser screenshots (click-to-zoom lightbox), API responses, SQL query results, logs, living-documentation update proposals, and **1-click Markdown export** for Azure DevOps / PR descriptions.

### Polished Human-in-the-Loop & Persistent Knowledge (`v0.3`)
- **Diff Coverage Auditor**: Compares real `git diff` across `/repos/*` against agent review cards, flagging any omitted migration/config/source file with 1-click inline real git diff and "Ask agent" button.
- **Living Service Cards & Cross-Session Glossary**: Persistent service passports (stacks, DB tables, dependencies, gotchas, local run commands, health URLs, recent PBIs) plus a workspace glossary where terms marked **Known ✓** are skipped by Cursor in future tasks.
- **Local Services Health Check**: One-click loopback ping (`localhost` / `127.0.0.1`) showing live UP/DOWN status and latency for your local stack.
- **Scratchpad & Activity Timeline (`N`) + Standalone HTML Evidence Pack**: Personal "Where did I leave off?" notes, activity timeline, Markdown export, and 1-click self-contained `.html` Evidence Pack with base64-embedded screenshots for Azure DevOps / QA.
- **Reversible Actions & Agent Queue (`Q`) + Built-in Guide (`?`)**: Edit/reset/cancel any queued question or verdict, instant Undo toasts, hover documentation tooltips, custom DevOps/Jira domain URL templates, EN/RU UI switcher, Dark/Light themes, and responsive slide-over sidebar (`[`).

> **Why zero LLM keys?** All intelligence stays inside your existing corporate Cursor / MCP setup (with your own Azure DevOps, DB, and codebase access). `devbrief-mcp` runs purely locally on `127.0.0.1` with local JSON + asset storage (`~/.devbrief/data`).

---

## How the Loop Works

```text
Cursor Agent (LLM + ADO/DB/Codebase)
        │  MCP tools (stdio)
        ▼
  devbrief mcp  ──► Local Store (~/.devbrief/data)
        │  SSE live updates
        ▼
  Local Web UI (http://127.0.0.1:4310)
        │  Agent Queue (Edit / Undo / Cancel) + Prompt for Cursor
        └──► devbrief_get_human_feedback ──► Cursor Agent
```

---

## Quick Start

### 1. Install globally
```bash
npm install -g devbrief-mcp
```

### 2. Initialize in your workspace / monorepo
```bash
cd /path/to/your-monorepo
devbrief init
```
This creates:
- `.cursor/rules/devbrief-workflow.mdc` — agent protocol for onboarding, decision-first review, and evidence packs;
- registers `"devbrief"` (`command: "devbrief"`, `args: ["mcp"]`) in `.cursor/mcp.json`.

*(Tip for corporate repos: add `.cursor/rules/devbrief-workflow.mdc` and `.cursor/mcp.json` to `.git/info/exclude` if you want to keep them local without touching `.gitignore`.)*

Reload MCP servers in **Cursor Settings → MCP** (you should see `devbrief` with **18 tools** and **3 prompts**).

### 3. Try the interactive demo (Python + C# monorepo example)
```bash
devbrief demo
```
Opens `http://127.0.0.1:4310/?session=PBI-48210` with sample AS-IS/TO-BE diagrams, walkthrough, glossary, C#→Python review cards, and Before/After evidence.

---

## CLI Commands

| Command | Description |
| --- | --- |
| `devbrief mcp [--port 4310]` | Run as stdio MCP server for Cursor (auto-starts local Web UI if not running, or syncs with existing UI) |
| `devbrief ui [--port 4310]` | Open the local Web UI manually |
| `devbrief init [dir]` | Generate Cursor rules and add `devbrief` to `.cursor/mcp.json` |
| `devbrief demo` | Seed a realistic Python + C# demo PBI session and open Web UI |
| `devbrief status` | Print data directory, UI server status, and active sessions |

**Environment variables:**
- `DEVBRIEF_PORT` — Local UI port (default: `4310`)
- `DEVBRIEF_DATA_DIR` — Custom storage directory (default: `~/.devbrief/data`)
- `DEVBRIEF_WORKITEM_URL_TEMPLATE` — Optional URL template for your company's Azure DevOps / Jira / tracker domain (supports `{num}` and `{id}`, e.g. `https://devops.mycompany.com/Collection/Project/_workitems/edit/{num}`). Can also be edited directly in the Web UI.

---

## MCP Surface (Full Agent Control)

### Tools (22)
- **Workspace & Sessions:** `devbrief_scan_workspace`, `devbrief_git_diff_summary`, `devbrief_create_session`, `devbrief_list_sessions`, `devbrief_get_session`, `devbrief_update_status`
- **Persistent Knowledge:** `devbrief_get_workspace_knowledge`, `devbrief_upsert_service_card`, `devbrief_list_service_cards`
- **Context Onboarding:** `devbrief_set_overview`, `devbrief_upsert_walkthrough`, `devbrief_upsert_glossary`, `devbrief_set_blast_radius`, `devbrief_upsert_open_questions`
- **Decision-First Review & Audit:** `devbrief_publish_review`, `devbrief_resolve_review_card`, `devbrief_audit_diff_coverage`
- **Regression & Evidence:** `devbrief_set_verification_plan`, `devbrief_attach_evidence`, `devbrief_propose_doc_updates`
- **Human ↔ Agent Sync:** `devbrief_get_human_feedback`, `devbrief_reply_to_feedback`

### Prompts (3)
- `start-pbi-onboarding`
- `prepare-behavioral-review`
- `run-regression-and-evidence`

---

## Daily Workflow with Cursor

1. **Start a task (Phase 0 — Onboarding):**
   > *"Take PBI #12345 from Azure DevOps. Scan the monorepo, read relevant root docs, impacted services in `/repos`, and check the DB schema. Create a `devbrief` session and build an incremental onboarding guide + Blast Radius. Do not edit code yet; send me the UI link."*
2. **Review & clarify in the browser:**
   Walk through each step, click highlighted glossary terms, hit **Explain simpler** on anything unclear (edit or cancel anytime in **Agent Queue**), answer Open Questions, and approve or add invariants. Click **Prompt for Cursor** in the header to copy the exact handoff prompt.
3. **Decision-First Code Review:**
   > *"Publish a decision-first review in `devbrief` (group by risk, translate unfamiliar C# patterns to Python mental models, collapse boilerplate)."*
4. **Verification & Regression Pack:**
   > *"Start services locally, verify the feature and Blast Radius regressions, attach screenshots and SQL/API checks to `devbrief`, and propose doc updates."*
   Click **Export MD** to paste a clean verification report straight into Azure DevOps or your Pull Request.

---

## License

MIT
