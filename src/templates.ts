import fs from 'node:fs';
import path from 'node:path';

export const CURSOR_RULE_CONTENT = `---
description: DevBrief MCP workflow for incremental PBI onboarding, decision-first code review, regression evidence, and living service cards
alwaysApply: true
---

# DevBrief Agent Protocol

This workspace uses the **devbrief** MCP server so the human developer never works blind across multi-service changes (Python, C#, etc.).

## Monorepo Layout
- Root directory contains documentation and specifications.
- \`/repos/*\` contains individual service repositories.
- When starting a task, use \`devbrief_scan_workspace\` to orient yourself quickly.

## Phase 0 — Context Onboarding (BEFORE writing code)
Whenever the user asks to start a PBI / feature / bugfix with DevBrief (or asks to explain a task before coding):
1. Call \`devbrief_get_workspace_knowledge\` first to load persistent **Service Cards** and see which glossary terms are already in \`knownTerms\` (do not waste time re-explaining terms the developer already knows).
2. Gather context from Azure DevOps / tracker (if available), root specs/docs, \`/repos/*\` code, and DB MCP (if schema/data context matters).
3. Create or update a session via \`devbrief_create_session\` (use PBI ID like \`PBI-12345\` as \`sessionId\`, pass \`workspacePath\`, set \`agentActivity\`).
4. Populate the Web UI progressively via MCP:
   - \`devbrief_set_overview\`: concise TL;DR, business goal, affected services, relevant root docs, and valid Mermaid \`asIsMermaid\` + \`toBeMermaid\` diagrams.
   - \`devbrief_upsert_walkthrough\`: 4–7 bite-sized ordered steps. Write \`simpleExplanation\` like onboarding a smart beginner (explicit cause -> effect, zero assumed memory of this service). Put deep implementation details in \`technicalDetails\` and attach \`codeRefs\`.
   - \`devbrief_upsert_glossary\`: explain NEW domain terms and unfamiliar stack terms (skip terms already in \`knownTerms\`; include analogies for a senior Python developer when covering C# / .NET concepts).
   - \`devbrief_set_blast_radius\`: identify neighboring services, tables, APIs, or jobs that could regress, plus explicit **invariants** that MUST NOT break.
   - \`devbrief_upsert_open_questions\`: list ambiguities and your default assumptions.
5. Clear \`agentActivity\` via \`devbrief_update_status\`, share the DevBrief Web UI link in chat, and **WAIT for the human to review/approve** before editing production code (unless they explicitly asked to proceed immediately).

## Syncing Human Feedback
Whenever the human says they reviewed DevBrief, left questions, or approved the spec/review:
1. Call \`devbrief_get_human_feedback\`.
2. Answer every pending question / "explain simpler" request directly via \`devbrief_reply_to_feedback\` (and update walkthrough/glossary if helpful).
3. Respect all answered Open Questions and approved invariants (including any \`addedByHuman\` invariants).

## Phase 2 — Decision-First Code Review (AFTER implementing)
Instead of dumping a huge raw diff:
1. Inspect actual changes (\`devbrief_git_diff_summary\` + \`git diff\`).
2. Call \`devbrief_publish_review\` grouping changes by **behavioral impact & risk**:
   - \`contract\`, \`database\`, \`security\` (usually \`critical\` or \`high\`)
   - \`business_logic\` & \`agent_decision\` (explicitly explain trade-offs or choices you made)
   - \`new_stack_bridge\` (for C#/.NET or unfamiliar stacks, fill \`stackBridgeNote\` translating the pattern into Python mental models)
   - \`boilerplate\` (\`low\` risk so the human can safely skip it)
3. Call \`devbrief_audit_diff_coverage\` to verify that NO modified migration, config, or source file was omitted from your review cards.
4. Share the Review UI URL and highlight the top items to check.
5. When addressing review feedback, call \`devbrief_resolve_review_card\` after fixing each card.

## Phase 3 — Regression Control, Evidence Pack & Living Service Cards
When verifying the implementation locally:
1. Call \`devbrief_set_verification_plan\` (\`setPhaseToVerification: true\`) with:
   - New PBI feature checks & edge cases
   - Regression checks directly linked to \`blastRadius\` items
   - DB / API state checks
2. Spin up services, verify in browser/API/DB, and call \`devbrief_attach_evidence\` with real screenshots (\`filePath\`), API responses, SQL results, or logs.
3. Call \`devbrief_propose_doc_updates\` for any root specs/docs that should be updated, and call \`devbrief_upsert_service_card\` to keep the persistent **Service Cards** (DB tables, gotchas, local run commands, health URLs) up to date for future tasks.
`;

export function initCursorWorkspace(targetDir: string): {
  ruleFile: string;
  mcpFile: string;
  mcpUpdated: boolean;
} {
  const absDir = path.resolve(targetDir);
  const rulesDir = path.join(absDir, '.cursor', 'rules');
  fs.mkdirSync(rulesDir, { recursive: true });

  const ruleFile = path.join(rulesDir, 'devbrief-workflow.mdc');
  fs.writeFileSync(ruleFile, CURSOR_RULE_CONTENT, 'utf8');

  const mcpFile = path.join(absDir, '.cursor', 'mcp.json');
  let mcpConfig: { mcpServers?: Record<string, unknown> } = {};
  if (fs.existsSync(mcpFile)) {
    try {
      mcpConfig = JSON.parse(fs.readFileSync(mcpFile, 'utf8')) as {
        mcpServers?: Record<string, unknown>;
      };
    } catch {
      mcpConfig = {};
    }
  }
  if (!mcpConfig.mcpServers || typeof mcpConfig.mcpServers !== 'object') {
    mcpConfig.mcpServers = {};
  }

  const alreadyConfigured = Boolean(mcpConfig.mcpServers['devbrief']);
  if (!alreadyConfigured) {
    mcpConfig.mcpServers['devbrief'] = {
      command: 'devbrief',
      args: ['mcp'],
    };
    fs.writeFileSync(mcpFile, JSON.stringify(mcpConfig, null, 2) + '\n', 'utf8');
  }

  return {
    ruleFile,
    mcpFile,
    mcpUpdated: !alreadyConfigured,
  };
}
