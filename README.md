# DevBrief (`devbrief-mcp`)

[![npm version](https://img.shields.io/npm/v/devbrief-mcp.svg)](https://www.npmjs.com/package/devbrief-mcp)
[![GitHub](https://img.shields.io/badge/GitHub-treenoder%2FDevBrief-181717?logo=github)](https://github.com/treenoder/DevBrief)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/treenoder/DevBrief/blob/main/LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18.18-brightgreen.svg)](https://nodejs.org)

**Stop working blind with AI coding agents.**

`devbrief-mcp` is a **100% local, zero-LLM-key MCP workbench** controlled by external coding agents (such as **Cursor** or any MCP-compatible IDE/agent). Instead of dumping massive diffs and walls of text into a narrow chat sidebar, your agent drives a structured local Web UI across the three stages of every engineering task:

1. **Incremental Context Onboarding (Phase 0)** — 1-screen executive map, zoomable AS-IS / TO-BE Mermaid diagrams, bite-sized walkthrough steps written like onboarding a newcomer (cause → effect), inline clickable glossary terms, **Blast Radius & Invariants** (including developer-added invariants), and Open Questions before writing a single line of code.
2. **Decision-First Code Review** — Changes grouped by behavioral impact & risk (`contract`, `database`, `business_logic`, `agent_decision`, `new_stack_bridge`) with boilerplate collapsed and 1-click bulk-approvable. Includes **Stack Bridge** callouts (translating unfamiliar language/framework idioms into a stack you know), focused diff copy, and deep links back into your editor.
3. **Regression Control & Evidence Pack** — Verification matrix covering both new requirements and Blast Radius regression checks, with Before/After browser screenshots (click-to-zoom lightbox), API responses, database query results, logs, living-documentation update proposals, and **1-click Markdown / HTML export** for pull requests and issue trackers.

### Key Capabilities
- **Diff Coverage Auditor**: Compares real `git diff` across your workspace or multi-repo services against agent review cards, flagging any omitted migration, config, or source file with 1-click inline real git diff and "Ask agent" button.
- **Living Service Cards & Cross-Session Glossary**: Persistent service passports (stacks, DB tables, dependencies, gotchas, local run commands, health URLs, recent tasks) plus a workspace glossary where terms marked **Known ✓** are skipped by agents in future tasks.
- **Local Services Health Check**: One-click loopback ping (`localhost` / `127.0.0.1`) showing live UP/DOWN status and latency for your local development stack.
- **Scratchpad & Activity Timeline (`N`) + Standalone HTML Evidence Pack**: Personal "Where did I leave off?" notes, activity timeline, Markdown export, and 1-click self-contained `.html` Evidence Pack with base64-embedded screenshots for PRs, issue trackers, or QA.
- **Reversible Actions & Agent Queue (`Q`) + Built-in Guide (`?`)**: Edit, reset, or cancel any queued question or verdict anytime, with instant Undo toasts, hover documentation tooltips, customizable issue-tracker URL templates (Jira, Linear, GitHub, GitLab, Azure DevOps, etc.), EN/RU UI switcher, Dark/Light themes, and responsive slide-over sidebar (`[`).

> **Why zero LLM keys?** All intelligence stays inside your existing MCP-capable coding agent and local environment. `devbrief-mcp` runs purely locally on `127.0.0.1` with local JSON + asset storage (`~/.devbrief/data`).

---

## How the Loop Works

```text
Coding Agent (MCP Client + Codebase / Docs / Tracker / DB)
        │  MCP tools (stdio)
        ▼
  devbrief mcp  ──► Local Store (~/.devbrief/data)
        │  SSE live updates
        ▼
  Local Web UI (http://127.0.0.1:4310)
        │  Agent Queue (Edit / Undo / Cancel) + Copy Handoff Prompt
        └──► devbrief_get_human_feedback ──► Coding Agent
```

---

## Quick Start

### 1. Install globally
```bash
npm install -g devbrief-mcp
```

### 2. Initialize in your workspace
```bash
cd /path/to/your-workspace
devbrief init
```
This creates:
- `.cursor/rules/devbrief-workflow.mdc` — agent protocol for onboarding, decision-first review, and evidence packs;
- registers `"devbrief"` (`command: "devbrief"`, `args: ["mcp"]`) in `.cursor/mcp.json`.

*(Tip: add `.cursor/rules/devbrief-workflow.mdc` and `.cursor/mcp.json` to `.git/info/exclude` if you prefer to keep them local without touching `.gitignore`.)*

Reload MCP servers in **Cursor Settings → MCP** (or connect `devbrief mcp` in any MCP client — you should see **22 tools** and **3 prompts**).

### 3. Try the interactive demo
```bash
devbrief demo
```
Opens `http://127.0.0.1:4310/?session=TASK-1042` with a full multi-service example including AS-IS/TO-BE diagrams, walkthrough, glossary, Service Cards, decision-first review, and Before/After evidence.

---

## CLI Commands

| Command | Description |
| --- | --- |
| `devbrief mcp [--port 4310]` | Run as stdio MCP server (auto-starts local Web UI if not running, or syncs with existing UI) |
| `devbrief ui [--port 4310]` | Open the local Web UI manually |
| `devbrief init [dir]` | Generate agent workflow rules and register `devbrief` in `.cursor/mcp.json` |
| `devbrief demo` | Seed a realistic multi-service demo session and open Web UI |
| `devbrief status` | Print data directory, UI server status, and active sessions |

**Environment variables:**
- `DEVBRIEF_PORT` — Local UI port (default: `4310`)
- `DEVBRIEF_DATA_DIR` — Custom storage directory (default: `~/.devbrief/data`)
- `DEVBRIEF_WORKITEM_URL_TEMPLATE` — Optional URL template for your issue tracker (supports `{id}` and `{num}`, e.g. `https://tracker.example.com/issues/{id}` or `https://jira.example.com/browse/{id}`). Can also be edited directly in the Web UI.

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
- `start-task-onboarding`
- `prepare-behavioral-review`
- `run-regression-and-evidence`

---

## Daily Workflow

1. **Start a task (Phase 0 — Onboarding):**
   > *"Take ticket #1042. Scan the workspace, read relevant docs and affected services, create a `devbrief` session, and build an incremental onboarding guide + Blast Radius. Do not edit code yet; send me the UI link."*
2. **Review & clarify in the browser:**
   Walk through each step, click highlighted glossary terms (mark familiar ones **Known ✓**), hit **Explain simpler** on anything unclear (edit or cancel anytime in **Agent Queue**), answer Open Questions, and approve or add invariants. Click **Prompt for Cursor** in the header to copy the exact handoff prompt.
3. **Decision-First Code Review:**
   > *"Publish a decision-first review in `devbrief` (group by risk, explain any unfamiliar stack idioms, collapse boilerplate, and audit git diff coverage)."*
4. **Verification & Regression Pack:**
   > *"Start services locally, verify the feature and Blast Radius regressions, attach screenshots and API/DB checks to `devbrief`, and propose doc updates."*
   Click **Export MD** or **HTML** to attach a clean verification report to your Pull Request or issue tracker.

---

## License

MIT
