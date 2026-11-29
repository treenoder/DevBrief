import fs from 'node:fs';
import path from 'node:path';

export const CURSOR_RULE_CONTENT = `---
description: DevBrief MCP workflow for incremental task onboarding, decision-first code review, regression evidence, and living service cards
alwaysApply: true
---

# DevBrief Agent Protocol

This workspace uses the **devbrief** MCP server so the developer never works blind across complex or multi-service changes.

## Workspace Orientation
- Use \`devbrief_scan_workspace\` to discover documentation files, repositories, stacks, git branches, and dirty files automatically (works for single-repo, monorepo, and multi-repo layouts).

## Phase 0 — Context Onboarding (BEFORE writing code)
Whenever the user asks to start a task, ticket, feature, or bugfix with DevBrief (or asks to explain a task before coding):
1. Call \`devbrief_get_workspace_knowledge\` first to load persistent **Service Cards** and see which glossary terms are already in \`knownTerms\` (do not waste time re-explaining terms the developer already knows).
2. Gather context from the issue tracker (if available), workspace docs/specs, relevant source code, and database schema/data (if relevant).
3. Create or update a session via \`devbrief_create_session\` (use a stable ticket ID like \`TASK-1042\` as \`sessionId\`, pass \`workspacePath\`, set \`agentActivity\`).
4. Populate the Web UI progressively via MCP:
   - \`devbrief_set_overview\`: concise TL;DR, business goal, affected services, relevant docs, and valid Mermaid \`asIsMermaid\` + \`toBeMermaid\` diagrams.
   - \`devbrief_upsert_walkthrough\`: 4–7 bite-sized ordered steps. Write \`simpleExplanation\` like onboarding a smart newcomer (explicit cause -> effect, zero assumed memory). Put deep implementation details in \`technicalDetails\` and attach \`codeRefs\`.
   - \`devbrief_upsert_glossary\`: explain NEW domain terms and unfamiliar stack/framework concepts (skip terms already in \`knownTerms\`; include clear analogies).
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
   - \`new_stack_bridge\` (when touching an unfamiliar language/framework, fill \`stackBridgeNote\` translating the pattern into a stack the developer knows well)
   - \`boilerplate\` (\`low\` risk so the human can safely skip it)
3. Call \`devbrief_audit_diff_coverage\` to verify that NO modified migration, config, or source file was omitted from your review cards.
4. Share the Review UI URL and highlight the top items to check.
5. When addressing review feedback, call \`devbrief_resolve_review_card\` after fixing each card.

## Phase 3 — Regression Control, Evidence Pack & Living Service Cards
When verifying the implementation locally:
1. Call \`devbrief_set_verification_plan\` (\`setPhaseToVerification: true\`) with:
   - New feature checks & edge cases
   - Regression checks directly linked to \`blastRadius\` items
   - DB / API state checks
2. Spin up services, verify in browser/API/DB, and call \`devbrief_attach_evidence\` with real screenshots (\`filePath\`), API responses, query results, or logs.
3. Call \`devbrief_propose_doc_updates\` for any workspace docs/specs that should be updated, and call \`devbrief_upsert_service_card\` to keep the persistent **Service Cards** (DB tables, gotchas, local run commands, health URLs) up to date for future tasks.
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
