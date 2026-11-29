import crypto from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { SessionStore, sanitizeId, resolveWorkItemUrl } from './store.js';
import {
  scanMonorepoWorkspace,
  getWorkspaceGitDiffSummary,
  computeGitDiffCoverage,
} from './workspace.js';
import type {
  DevBriefSession,
  BlastRadiusItem,
  WalkthroughStep,
  ReviewCard,
  VerificationScenario,
  EvidenceItem,
  DocUpdateProposal,
} from './types.js';

const codeRefSchema = z.object({
  path: z.string().describe('Absolute path or path relative to workspace root (e.g. services/api/src/handler.ts)'),
  startLine: z.number().int().positive().optional(),
  endLine: z.number().int().positive().optional(),
  symbol: z.string().optional().describe('Function, class, or endpoint name'),
  note: z.string().optional(),
});

const riskSchema = z.enum(['critical', 'high', 'medium', 'low']);

const phaseSchema = z.enum([
  'onboarding',
  'spec_approved',
  'implementing',
  'review',
  'verification',
  'done',
]);

export interface McpServerOptions {
  store: SessionStore;
  uiBaseUrl: string;
  onMutate?: (sessionId: string) => void;
}

function okJson(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  };
}

function sessionUrl(baseUrl: string, sessionId: string, tab?: string): string {
  const params = new URLSearchParams({ session: sessionId });
  if (tab) params.set('tab', tab);
  return `${baseUrl}/?${params.toString()}`;
}

export function createDevBriefMcpServer(options: McpServerOptions): McpServer {
  const { store, uiBaseUrl, onMutate } = options;

  const notify = (sessionId: string) => {
    try {
      onMutate?.(sessionId);
    } catch {
      // non-fatal
    }
  };

  const server = new McpServer({
    name: 'devbrief',
    version: '0.1.0',
  });

  // =========================================================================
  // 1. WORKSPACE & SESSION MANAGEMENT
  // =========================================================================

  server.tool(
    'devbrief_scan_workspace',
    'Scan a workspace directory (docs/specs and any nested service repositories) to inspect stacks, git branches, and dirty files.',
    {
      workspacePath: z.string().describe('Absolute path to the workspace or repository root'),
    },
    async ({ workspacePath }) => {
      const scan = scanMonorepoWorkspace(workspacePath);
      return okJson(scan);
    }
  );

  server.tool(
    'devbrief_git_diff_summary',
    'Get concise git diff --stat and untracked files across the workspace or a specific nested repository.',
    {
      workspacePath: z.string().describe('Absolute path to the workspace root directory'),
      repoName: z.string().optional().describe('Optional nested repo or service folder name'),
    },
    async ({ workspacePath, repoName }) => {
      const diffs = getWorkspaceGitDiffSummary(workspacePath, repoName);
      return okJson({ workspacePath, repos: diffs });
    }
  );

  server.tool(
    'devbrief_create_session',
    'Create (or update metadata of) a DevBrief session for a task or ticket. Returns the sessionId and live Web UI URL.',
    {
      sessionId: z.string().optional().describe('Optional stable ID such as TASK-1042 or PROJ-123'),
      title: z.string().describe('Short clear title of the task or feature'),
      pbiId: z.string().optional().describe('Ticket / issue ID (e.g. TASK-1042, PROJ-123)'),
      pbiUrl: z
        .string()
        .optional()
        .describe(
          'Optional direct URL to the issue/ticket on any tracker domain (Jira, Linear, GitHub, GitLab, Azure DevOps, etc.). If omitted, auto-generated from the user workItemUrlTemplate config when available.'
        ),
      workspacePath: z.string().optional().describe('Absolute path to workspace root (used for editor deep links and diff auditing)'),
      phase: phaseSchema.optional().default('onboarding'),
      agentActivity: z.string().optional().describe('Current live status shown in the UI banner'),
    },
    async (args) => {
      const id = sanitizeId(args.sessionId || args.pbiId || args.title);
      const existing = store.getSession(id);
      const now = new Date().toISOString();
      const effectivePbiId = args.pbiId ?? existing?.pbiId;
      const resolvedUrl = resolveWorkItemUrl(
        effectivePbiId,
        args.pbiUrl ?? existing?.pbiUrl,
        store.getConfig()
      );

      const session: DevBriefSession = existing
        ? {
            ...existing,
            title: args.title,
            pbiId: effectivePbiId,
            pbiUrl: resolvedUrl,
            workspacePath: args.workspacePath ?? existing.workspacePath,
            phase: args.phase ?? existing.phase,
            agentActivity: args.agentActivity ?? existing.agentActivity,
          }
        : {
            id,
            title: args.title,
            pbiId: effectivePbiId,
            pbiUrl: resolvedUrl,
            workspacePath: args.workspacePath,
            phase: args.phase ?? 'onboarding',
            agentActivity: args.agentActivity,
            createdAt: now,
            updatedAt: now,
            walkthrough: [],
            glossary: [],
            blastRadius: [],
            openQuestions: [],
            reviewCards: [],
            verificationScenarios: [],
            docUpdates: [],
            feedback: [],
          };

      store.appendActivity(
        session,
        'agent',
        existing ? `Updated session metadata (${session.phase})` : `Created session "${session.title}"`
      );
      store.saveSession(session);
      notify(session.id);

      return okJson({
        sessionId: session.id,
        uiUrl: sessionUrl(uiBaseUrl, session.id, 'onboarding'),
        phase: session.phase,
        existed: Boolean(existing),
      });
    }
  );

  server.tool(
    'devbrief_list_sessions',
    'List all DevBrief sessions with their current phase, pending human questions, and review/verification counts.',
    {},
    async () => {
      const sessions = store.listSessions();
      return okJson({
        uiBaseUrl,
        sessions: sessions.map((s) => ({
          ...s,
          uiUrl: sessionUrl(uiBaseUrl, s.id),
        })),
      });
    }
  );

  server.tool(
    'devbrief_get_session',
    'Fetch the full state (or a single section) of a DevBrief session.',
    {
      sessionId: z.string(),
      section: z
        .enum(['all', 'overview', 'walkthrough', 'glossary', 'blastRadius', 'openQuestions', 'reviewCards', 'verificationScenarios', 'docUpdates', 'feedback'])
        .optional()
        .default('all'),
    },
    async ({ sessionId, section }) => {
      const session = store.getSession(sessionId);
      if (!session) {
        return okJson({ error: `Session "${sessionId}" not found` });
      }
      if (section === 'all') {
        return okJson({ uiUrl: sessionUrl(uiBaseUrl, session.id), session });
      }
      return okJson({
        sessionId: session.id,
        phase: session.phase,
        [section]: session[section],
      });
    }
  );

  server.tool(
    'devbrief_update_status',
    'Update the session phase and/or live agent activity message displayed at the top of the Web UI.',
    {
      sessionId: z.string(),
      phase: phaseSchema.optional(),
      agentActivity: z.string().nullable().optional().describe('Pass null or empty string to clear the live banner'),
    },
    async ({ sessionId, phase, agentActivity }) => {
      const updated = store.updateSession(sessionId, (s) => {
        if (phase) s.phase = phase;
        if (agentActivity !== undefined) {
          s.agentActivity = agentActivity || undefined;
        }
      });
      notify(updated.id);
      return okJson({
        sessionId: updated.id,
        phase: updated.phase,
        agentActivity: updated.agentActivity ?? null,
        uiUrl: sessionUrl(uiBaseUrl, updated.id),
      });
    }
  );

  // =========================================================================
  // 2. STAGE 1: INCREMENTAL CONTEXT ONBOARDING
  // =========================================================================

  server.tool(
    'devbrief_set_overview',
    'Set the 1-screen executive overview, affected services, relevant root docs, and AS-IS / TO-BE Mermaid architecture diagrams.',
    {
      sessionId: z.string(),
      tldr: z.string().describe('2-4 sentence plain-language summary of the task'),
      businessGoal: z.string().describe('Why the business/user needs this change'),
      whyNow: z.string().optional().describe('Context or trigger for this task'),
      affectedServices: z.array(z.string()).default([]),
      relevantDocs: z.array(codeRefSchema).default([]),
      asIsMermaid: z.string().optional().describe('Valid Mermaid diagram (flowchart LR/TD or sequenceDiagram) showing current system behavior'),
      toBeMermaid: z.string().optional().describe('Valid Mermaid diagram showing target behavior after this task'),
    },
    async (args) => {
      const updated = store.updateSession(args.sessionId, (s) => {
        s.overview = {
          tldr: args.tldr,
          businessGoal: args.businessGoal,
          whyNow: args.whyNow,
          affectedServices: args.affectedServices,
          relevantDocs: args.relevantDocs,
          asIsMermaid: args.asIsMermaid,
          toBeMermaid: args.toBeMermaid,
          updatedAt: new Date().toISOString(),
        };
        store.appendActivity(s, 'agent', 'Published 1-screen overview & AS-IS/TO-BE diagrams');
      });
      notify(updated.id);
      return okJson({
        ok: true,
        sessionId: updated.id,
        uiUrl: sessionUrl(uiBaseUrl, updated.id, 'onboarding'),
      });
    }
  );

  server.tool(
    'devbrief_upsert_walkthrough',
    'Publish or update incremental, bite-sized walkthrough steps that onboard the human developer like a beginner (cause & effect first, code refs collapsible).',
    {
      sessionId: z.string(),
      replaceAll: z.boolean().optional().default(false),
      steps: z.array(
        z.object({
          id: z.string(),
          order: z.number().int().min(1),
          title: z.string(),
          service: z.string().optional(),
          simpleExplanation: z.string().describe('Clear beginner-friendly explanation with cause -> effect, no assumed memory'),
          whyItMatters: z.string().optional().describe('Why this part exists and how it affects the feature or existing behavior'),
          technicalDetails: z.string().optional().describe('Deeper implementation notes (hidden behind an expandable section by default)'),
          codeRefs: z.array(codeRefSchema).default([]),
          relatedTerms: z.array(z.string()).default([]).describe('Glossary term names mentioned in this step'),
        })
      ),
    },
    async ({ sessionId, replaceAll, steps }) => {
      const updated = store.updateSession(sessionId, (s) => {
        const existingMap = new Map<string, WalkthroughStep>(s.walkthrough.map((w) => [w.id, w]));
        if (replaceAll) {
          s.walkthrough = steps
            .map((st) => ({
              ...st,
              humanUnderstood: existingMap.get(st.id)?.humanUnderstood ?? false,
            }))
            .sort((a, b) => a.order - b.order);
        } else {
          for (const st of steps) {
            const prev = existingMap.get(st.id);
            existingMap.set(st.id, {
              ...st,
              humanUnderstood: prev?.humanUnderstood ?? false,
            });
          }
          s.walkthrough = Array.from(existingMap.values()).sort((a, b) => a.order - b.order);
        }
      });
      notify(updated.id);
      return okJson({
        ok: true,
        sessionId: updated.id,
        stepCount: updated.walkthrough.length,
        uiUrl: sessionUrl(uiBaseUrl, updated.id, 'onboarding'),
      });
    }
  );

  server.tool(
    'devbrief_upsert_glossary',
    'Add or update domain/architecture glossary terms. Terms are automatically highlighted inline inside walkthrough explanations so the human can click any unfamiliar term.',
    {
      sessionId: z.string(),
      terms: z.array(
        z.object({
          term: z.string(),
          shortDef: z.string().describe('One-line definition for quick tooltip/preview'),
          beginnerExplanation: z.string().describe('Plain-language explanation with concrete context from this project'),
          analogy: z.string().optional().describe('Simple real-world or cross-stack analogy'),
          whereUsed: z.string().optional(),
          codeRef: codeRefSchema.optional(),
        })
      ),
    },
    async ({ sessionId, terms }) => {
      const updated = store.updateSession(sessionId, (s) => {
        const map = new Map(s.glossary.map((g) => [g.term.toLowerCase(), g]));
        for (const t of terms) {
          map.set(t.term.toLowerCase(), t);
        }
        s.glossary = Array.from(map.values()).sort((a, b) => a.term.localeCompare(b.term));
      });
      // Sync into persistent cross-session workspace glossary (preserving knownByHuman flags)
      store.syncGlossaryTerms(terms);
      notify(updated.id);
      return okJson({ ok: true, sessionId: updated.id, termCount: updated.glossary.length });
    }
  );

  server.tool(
    'devbrief_set_blast_radius',
    'Publish impacted areas, neighboring services/tables/APIs, what could regress, and invariants that must NOT break (include real DB/API findings when checked).',
    {
      sessionId: z.string(),
      replaceAll: z.boolean().optional().default(false),
      items: z.array(
        z.object({
          id: z.string(),
          service: z.string(),
          area: z.string().describe('Endpoint, table, queue, job, or feature area'),
          riskLevel: riskSchema,
          howItCurrentlyWorks: z.string(),
          whatCouldBreak: z.string(),
          invariant: z.string().describe('Explicit rule that must stay true after our change'),
          dbOrApiEvidence: z.string().optional().describe('Observed fact from DB query, spec doc, or API contract'),
          codeRefs: z.array(codeRefSchema).default([]),
        })
      ),
    },
    async ({ sessionId, replaceAll, items }) => {
      const updated = store.updateSession(sessionId, (s) => {
        const prevMap = new Map<string, BlastRadiusItem>(s.blastRadius.map((b) => [b.id, b]));
        if (replaceAll) {
          s.blastRadius = items.map((item) => ({
            ...item,
            humanApproved: prevMap.get(item.id)?.humanApproved ?? false,
            humanNote: prevMap.get(item.id)?.humanNote,
          }));
        } else {
          for (const item of items) {
            const prev = prevMap.get(item.id);
            prevMap.set(item.id, {
              ...item,
              humanApproved: prev?.humanApproved ?? false,
              humanNote: prev?.humanNote,
            });
          }
          s.blastRadius = Array.from(prevMap.values());
        }
      });
      notify(updated.id);
      return okJson({ ok: true, sessionId: updated.id, blastRadiusCount: updated.blastRadius.length });
    }
  );

  server.tool(
    'devbrief_upsert_open_questions',
    'Publish ambiguities, edge cases, or assumptions from the task that need human confirmation before or during implementation.',
    {
      sessionId: z.string(),
      questions: z.array(
        z.object({
          id: z.string(),
          question: z.string(),
          context: z.string().optional(),
          agentDefaultAssumption: z.string().describe('What the agent will assume if the human approves default'),
          options: z.array(z.string()).optional(),
          impact: z.string().optional(),
        })
      ),
    },
    async ({ sessionId, questions }) => {
      const updated = store.updateSession(sessionId, (s) => {
        const map = new Map(s.openQuestions.map((q) => [q.id, q]));
        for (const q of questions) {
          const prev = map.get(q.id);
          map.set(q.id, {
            ...q,
            humanAnswer: prev?.humanAnswer,
            answeredAt: prev?.answeredAt,
          });
        }
        s.openQuestions = Array.from(map.values());
      });
      notify(updated.id);
      return okJson({ ok: true, sessionId: updated.id, openQuestionCount: updated.openQuestions.length });
    }
  );

  // =========================================================================
  // 3. STAGE 2: DECISION-FIRST CODE REVIEW
  // =========================================================================

  server.tool(
    'devbrief_publish_review',
    'Publish grouped behavioral code review cards (organized by risk, contracts, DB changes, agent decisions, and new-stack bridges instead of raw alphabetical file lists).',
    {
      sessionId: z.string(),
      replaceAll: z.boolean().optional().default(false),
      setPhaseToReview: z.boolean().optional().default(true),
      cards: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          category: z.enum([
            'contract',
            'database',
            'business_logic',
            'agent_decision',
            'new_stack_bridge',
            'security',
            'boilerplate',
          ]),
          risk: riskSchema,
          service: z.string().optional(),
          stack: z.string().optional().describe('e.g. TypeScript, Go, Rust, SQL, React'),
          summary: z.string(),
          beforeBehavior: z.string().optional(),
          afterBehavior: z.string(),
          whyAgentChoseThis: z.string().optional().describe('Trade-offs or assumptions the agent made here'),
          stackBridgeNote: z
            .string()
            .optional()
            .describe('Helpful mental-model translation when touching an unfamiliar language or framework'),
          diffs: z
            .array(
              z.object({
                filePath: z.string(),
                startLine: z.number().int().positive().optional(),
                language: z.string().optional(),
                snippet: z.string().describe('Focused unified diff or key changed lines'),
              })
            )
            .default([]),
          codeRefs: z.array(codeRefSchema).default([]),
        })
      ),
    },
    async ({ sessionId, replaceAll, setPhaseToReview, cards }) => {
      const now = new Date().toISOString();
      const updated = store.updateSession(sessionId, (s) => {
        if (setPhaseToReview) s.phase = 'review';
        const prevMap = new Map<string, ReviewCard>(s.reviewCards.map((c) => [c.id, c]));
        if (replaceAll) {
          s.reviewCards = cards.map((c) => {
            const prev = prevMap.get(c.id);
            return {
              ...c,
              humanVerdict: prev?.humanVerdict ?? 'pending',
              humanComment: prev?.humanComment,
              agentResolution: prev?.agentResolution,
              updatedAt: now,
            };
          });
        } else {
          for (const c of cards) {
            const prev = prevMap.get(c.id);
            prevMap.set(c.id, {
              ...c,
              humanVerdict: prev?.humanVerdict ?? 'pending',
              humanComment: prev?.humanComment,
              agentResolution: prev?.agentResolution,
              updatedAt: now,
            });
          }
          s.reviewCards = Array.from(prevMap.values());
        }
        store.appendActivity(s, 'agent', `Published ${cards.length} behavioral review card(s)`);
      });
      notify(updated.id);
      return okJson({
        ok: true,
        sessionId: updated.id,
        reviewCardCount: updated.reviewCards.length,
        uiUrl: sessionUrl(uiBaseUrl, updated.id, 'review'),
      });
    }
  );

  server.tool(
    'devbrief_resolve_review_card',
    'Record how the agent addressed a human review comment or change request on a review card, optionally updating its diff snippet.',
    {
      sessionId: z.string(),
      cardId: z.string(),
      resolution: z.string().describe('Clear explanation of what was fixed or why the implementation works this way'),
      resetVerdictToPending: z.boolean().optional().default(true),
      updatedDiffs: z
        .array(
          z.object({
            filePath: z.string(),
            startLine: z.number().int().positive().optional(),
            language: z.string().optional(),
            snippet: z.string(),
          })
        )
        .optional(),
    },
    async ({ sessionId, cardId, resolution, resetVerdictToPending, updatedDiffs }) => {
      const updated = store.updateSession(sessionId, (s) => {
        const card = s.reviewCards.find((c) => c.id === cardId);
        if (!card) throw new Error(`Review card "${cardId}" not found`);
        card.agentResolution = resolution;
        if (updatedDiffs) card.diffs = updatedDiffs;
        if (resetVerdictToPending) card.humanVerdict = 'pending';
        card.updatedAt = new Date().toISOString();
      });
      notify(updated.id);
      return okJson({ ok: true, sessionId: updated.id, cardId });
    }
  );

  // =========================================================================
  // 4. STAGE 3: REGRESSION CONTROL & EVIDENCE PACK
  // =========================================================================

  server.tool(
    'devbrief_set_verification_plan',
    'Publish or update verification and regression test scenarios (new feature checks + blast-radius regression checks + DB checks).',
    {
      sessionId: z.string(),
      replaceAll: z.boolean().optional().default(false),
      setPhaseToVerification: z.boolean().optional().default(false),
      scenarios: z.array(
        z.object({
          id: z.string(),
          title: z.string(),
          kind: z.enum(['feature', 'regression', 'edge_case', 'db_check']),
          service: z.string().optional(),
          steps: z.array(z.string()).default([]),
          expectedOutcome: z.string(),
          actualOutcome: z.string().optional(),
          status: z.enum(['pending', 'passed', 'failed', 'blocked']).default('pending'),
          linkedBlastRadiusId: z.string().optional(),
        })
      ),
    },
    async ({ sessionId, replaceAll, setPhaseToVerification, scenarios }) => {
      const now = new Date().toISOString();
      const updated = store.updateSession(sessionId, (s) => {
        if (setPhaseToVerification) s.phase = 'verification';
        const prevMap = new Map<string, VerificationScenario>(
          s.verificationScenarios.map((v) => [v.id, v])
        );
        if (replaceAll) {
          s.verificationScenarios = scenarios.map((sc) => {
            const prev = prevMap.get(sc.id);
            return {
              ...sc,
              evidence: prev?.evidence ?? [],
              humanVerdict: prev?.humanVerdict ?? 'pending',
              humanComment: prev?.humanComment,
              updatedAt: now,
            };
          });
        } else {
          for (const sc of scenarios) {
            const prev = prevMap.get(sc.id);
            prevMap.set(sc.id, {
              ...sc,
              evidence: prev?.evidence ?? [],
              humanVerdict: prev?.humanVerdict ?? 'pending',
              humanComment: prev?.humanComment,
              updatedAt: now,
            });
          }
          s.verificationScenarios = Array.from(prevMap.values());
        }
      });
      notify(updated.id);
      return okJson({
        ok: true,
        sessionId: updated.id,
        scenarioCount: updated.verificationScenarios.length,
        uiUrl: sessionUrl(uiBaseUrl, updated.id, 'verification'),
      });
    }
  );

  server.tool(
    'devbrief_attach_evidence',
    'Attach concrete verification evidence (local browser screenshot path, before/after screenshots, API response JSON, SQL query result, or log excerpt) to a verification scenario.',
    {
      sessionId: z.string(),
      scenarioId: z.string(),
      kind: z.enum(['screenshot', 'api_response', 'db_query', 'log', 'before_after', 'note']),
      title: z.string(),
      description: z.string().optional(),
      content: z.string().optional().describe('Text/JSON/SQL/log payload'),
      filePath: z.string().optional().describe('Local path to screenshot image file to copy into session assets'),
      beforeFilePath: z.string().optional().describe('Optional local path to BEFORE screenshot for before_after comparisons'),
      updateScenarioStatus: z.enum(['pending', 'passed', 'failed', 'blocked']).optional(),
      actualOutcome: z.string().optional(),
    },
    async (args) => {
      let assetFile: string | undefined;
      let beforeAssetFile: string | undefined;

      if (args.filePath) {
        assetFile = store.copyAssetFile(args.sessionId, args.filePath, args.title);
      }
      if (args.beforeFilePath) {
        beforeAssetFile = store.copyAssetFile(args.sessionId, args.beforeFilePath, `before-${args.title}`);
      }

      const item: EvidenceItem = {
        id: `ev-${crypto.randomBytes(4).toString('hex')}`,
        kind: args.kind,
        title: args.title,
        description: args.description,
        content: args.content,
        assetFile,
        beforeAssetFile,
        createdAt: new Date().toISOString(),
      };

      const updated = store.updateSession(args.sessionId, (s) => {
        const scenario = s.verificationScenarios.find((v) => v.id === args.scenarioId);
        if (!scenario) {
          throw new Error(`Verification scenario "${args.scenarioId}" not found`);
        }
        scenario.evidence.push(item);
        if (args.updateScenarioStatus) scenario.status = args.updateScenarioStatus;
        if (args.actualOutcome) scenario.actualOutcome = args.actualOutcome;
        scenario.updatedAt = new Date().toISOString();
        store.appendActivity(s, 'agent', `Attached ${args.kind} evidence: "${args.title}"`);
      });

      notify(updated.id);
      return okJson({
        ok: true,
        sessionId: updated.id,
        scenarioId: args.scenarioId,
        evidenceId: item.id,
        assetFile: assetFile ?? null,
        uiUrl: sessionUrl(uiBaseUrl, updated.id, 'verification'),
      });
    }
  );

  server.tool(
    'devbrief_propose_doc_updates',
    'Propose living-documentation updates to workspace docs/specs or service cards so team knowledge stays accurate after this task.',
    {
      sessionId: z.string(),
      proposals: z.array(
        z.object({
          id: z.string(),
          docPath: z.string(),
          section: z.string().optional(),
          reason: z.string(),
          proposedChange: z.string(),
          status: z.enum(['proposed', 'approved', 'skipped', 'applied']).optional(),
        })
      ),
    },
    async ({ sessionId, proposals }) => {
      const updated = store.updateSession(sessionId, (s) => {
        const map = new Map<string, DocUpdateProposal>(s.docUpdates.map((d) => [d.id, d]));
        for (const p of proposals) {
          const prev = map.get(p.id);
          map.set(p.id, {
            ...p,
            status: p.status ?? prev?.status ?? 'proposed',
          });
        }
        s.docUpdates = Array.from(map.values());
      });
      notify(updated.id);
      return okJson({ ok: true, sessionId: updated.id, docUpdateCount: updated.docUpdates.length });
    }
  );

  // =========================================================================
  // 5. HUMAN <-> AGENT FEEDBACK SYNC
  // =========================================================================

  server.tool(
    'devbrief_get_human_feedback',
    'Read all pending questions ("explain simpler", "show DB example"), answered Open Questions, approved/edited invariants, review verdicts/comments, and verification re-check requests submitted by the human in the Web UI.',
    {
      sessionId: z.string(),
      onlyPending: z.boolean().optional().default(true),
    },
    async ({ sessionId, onlyPending }) => {
      const s = store.getSession(sessionId);
      if (!s) return okJson({ error: `Session "${sessionId}" not found` });

      const feedbackItems = onlyPending
        ? s.feedback.filter((f) => f.status === 'pending')
        : s.feedback;

      const answeredQuestions = s.openQuestions.filter((q) => Boolean(q.humanAnswer?.trim()));
      const unansweredQuestions = s.openQuestions.filter((q) => !q.humanAnswer?.trim());

      const reviewActionItems = s.reviewCards
        .filter((c) => c.humanVerdict === 'request_change' || c.humanVerdict === 'ask_why')
        .map((c) => ({
          cardId: c.id,
          title: c.title,
          verdict: c.humanVerdict,
          humanComment: c.humanComment,
          service: c.service,
        }));

      const verificationRechecks = s.verificationScenarios
        .filter((v) => v.humanVerdict === 'recheck')
        .map((v) => ({
          scenarioId: v.id,
          title: v.title,
          humanComment: v.humanComment,
        }));

      const approvedInvariants = s.blastRadius
        .filter((b) => b.humanApproved || b.humanNote || b.addedByHuman)
        .map((b) => ({
          id: b.id,
          service: b.service,
          area: b.area,
          invariant: b.invariant,
          humanApproved: b.humanApproved,
          humanNote: b.humanNote,
          addedByHuman: Boolean(b.addedByHuman),
        }));

      const approvedDocUpdates = s.docUpdates.filter((d) => d.status === 'approved');

      return okJson({
        sessionId: s.id,
        phase: s.phase,
        specApprovedAt: s.specApprovedAt ?? null,
        reviewApprovedAt: s.reviewApprovedAt ?? null,
        walkthroughProgress: {
          understood: s.walkthrough.filter((w) => w.humanUnderstood).length,
          total: s.walkthrough.length,
        },
        pendingQuestionsFromHuman: feedbackItems,
        answeredOpenQuestions: answeredQuestions.map((q) => ({
          id: q.id,
          question: q.question,
          humanAnswer: q.humanAnswer,
        })),
        unansweredOpenQuestionsCount: unansweredQuestions.length,
        approvedInvariants,
        reviewActionItems,
        verificationRechecks,
        approvedDocUpdates,
      });
    }
  );

  server.tool(
    'devbrief_reply_to_feedback',
    'Answer a specific human question or "explain simpler" request submitted from the Web UI. The answer appears immediately inline in the browser.',
    {
      sessionId: z.string(),
      feedbackId: z.string(),
      reply: z.string().describe('Clear, tailored answer (or simpler explanation with concrete examples/analogies)'),
      markStatus: z.enum(['answered', 'resolved']).optional().default('answered'),
    },
    async ({ sessionId, feedbackId, reply, markStatus }) => {
      const updated = store.updateSession(sessionId, (s) => {
        const item = s.feedback.find((f) => f.id === feedbackId);
        if (!item) throw new Error(`Feedback item "${feedbackId}" not found`);
        item.agentReply = reply;
        item.status = markStatus;
        item.repliedAt = new Date().toISOString();
        store.appendActivity(s, 'agent', `Replied to question: "${item.message.slice(0, 60)}"`);
      });
      notify(updated.id);
      return okJson({ ok: true, sessionId: updated.id, feedbackId, status: markStatus });
    }
  );

  // =========================================================================
  // 5b. PERSISTENT WORKSPACE KNOWLEDGE & DIFF COVERAGE AUDIT
  // =========================================================================

  server.tool(
    'devbrief_get_workspace_knowledge',
    'Read persistent knowledge across tasks: all saved Service Cards (architecture, DB tables, gotchas, local run commands) and Workspace Glossary split into knownByHuman (skip re-explaining) vs unknownTerms (explain simply). Call this at Phase 0 before onboarding!',
    {},
    async () => {
      const services = store.listServiceCards();
      const glossary = store.listWorkspaceGlossary();
      return okJson({
        serviceCards: services,
        knownTerms: glossary.filter((g) => g.knownByHuman).map((g) => g.term),
        unknownTerms: glossary.filter((g) => !g.knownByHuman),
      });
    }
  );

  server.tool(
    'devbrief_upsert_service_card',
    'Create or update a persistent Service Card (living passport for a service/module) with purpose, stacks, DB tables, dependencies, gotchas, local run command, and health URL.',
    {
      id: z.string().optional(),
      name: z.string(),
      repoPath: z.string().describe('Relative path to the service or module (e.g. services/api-gateway)'),
      stacks: z.array(z.string()).default([]),
      purpose: z.string(),
      keyFlows: z.array(z.string()).default([]),
      databasesAndTables: z.array(z.string()).default([]),
      dependsOn: z.array(z.string()).default([]),
      usedBy: z.array(z.string()).default([]),
      gotchas: z.array(z.string()).default([]),
      localRunCommand: z.string().optional(),
      healthUrl: z.string().optional().describe('Local loopback health URL, e.g. http://127.0.0.1:4000/health'),
      ownerTeam: z.string().optional(),
      linkSessionId: z.string().optional().describe('Optional task sessionId that touched this service'),
    },
    async (args) => {
      const card = store.upsertServiceCard(args);
      notify(args.linkSessionId || 'knowledge');
      return okJson({ ok: true, serviceCard: card });
    }
  );

  server.tool(
    'devbrief_list_service_cards',
    'List all persistent Service Cards saved across tasks.',
    {},
    async () => {
      return okJson({ serviceCards: store.listServiceCards() });
    }
  );

  server.tool(
    'devbrief_audit_diff_coverage',
    'Compare real git-modified files in session.workspacePath against files covered by reviewCards to ensure no migration, config, or hidden edit was omitted from the review.',
    {
      sessionId: z.string(),
    },
    async ({ sessionId }) => {
      const s = store.getSession(sessionId);
      if (!s) return okJson({ error: `Session "${sessionId}" not found` });
      const report = computeGitDiffCoverage(s.workspacePath, s.reviewCards);
      return okJson(report);
    }
  );

  // =========================================================================
  // 6. MCP PROMPTS (One-click workflows in Cursor)
  // =========================================================================

  server.prompt(
    'start-task-onboarding',
    'Investigate a task/ticket across the workspace, docs, issue tracker, and DBs, then publish an incremental beginner-friendly briefing in DevBrief.',
    {
      taskRef: z.string().describe('Ticket ID, URL, or task description'),
      workspacePath: z.string().optional().describe('Absolute path to workspace root'),
    },
    async ({ taskRef, workspacePath }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Start a DevBrief Phase-0 Context Onboarding for: ${taskRef}`,
              workspacePath ? `Workspace root: ${workspacePath}` : '',
              '',
              'Follow this exact protocol:',
              '1. Call devbrief_get_workspace_knowledge to load existing Service Cards and knownTerms, then call devbrief_scan_workspace to map docs and services.',
              '2. Read the ticket details (from your issue tracker MCP if available), relevant workspace docs, and impacted services.',
              '3. Call devbrief_create_session with a clear sessionId (e.g. TASK-1042), workspacePath, and agentActivity="Investigating context...".',
              '4. Call devbrief_set_overview with a 1-screen TL;DR, business goal, affected services, relevant docs, and valid Mermaid AS-IS and TO-BE diagrams.',
              '5. Call devbrief_upsert_walkthrough with 4-7 bite-sized ordered steps. Write simpleExplanation like onboarding a smart newcomer (cause -> effect, zero assumed memory). Put deep code details in technicalDetails and attach codeRefs.',
              '6. Call devbrief_upsert_glossary for new non-obvious domain or stack terms (skip knownTerms).',
              '7. Call devbrief_set_blast_radius listing neighboring services/tables/APIs that could regress and explicit invariants that MUST NOT break.',
              '8. Call devbrief_upsert_open_questions for any ambiguities or assumptions.',
              '9. Clear agentActivity with devbrief_update_status, give me the DevBrief UI link, and WAIT for my review/approval before editing code.',
            ]
              .filter(Boolean)
              .join('\n'),
          },
        },
      ],
    })
  );

  server.prompt(
    'prepare-behavioral-review',
    'Inspect git diffs across impacted repos and publish Decision-First review cards in DevBrief.',
    {
      sessionId: z.string(),
    },
    async ({ sessionId }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Prepare a Decision-First Code Review in DevBrief for session "${sessionId}".`,
              '1. Inspect git diffs across the modified repos (use devbrief_git_diff_summary + git diff).',
              '2. Group changes by behavioral meaning & risk — NOT alphabetically by file:',
              '   - contract / database / security (critical/high)',
              '   - business_logic & agent_decision (explicitly explain every assumption or trade-off you chose)',
              '   - new_stack_bridge (for unfamiliar languages/frameworks, include stackBridgeNote translating idioms to a familiar stack)',
              '   - boilerplate (low risk, concise summary so the human can skip reading it)',
              '3. Call devbrief_publish_review with focused diff snippets and Before -> After behavior summaries, then verify coverage via devbrief_audit_diff_coverage.',
              '4. Return the DevBrief Review UI URL and highlight the top 3 items I should inspect first.',
            ].join('\n'),
          },
        },
      ],
    })
  );

  server.prompt(
    'run-regression-and-evidence',
    'Verify the feature and Blast Radius regressions locally, then attach screenshots/API/DB evidence to DevBrief.',
    {
      sessionId: z.string(),
    },
    async ({ sessionId }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Build the Verification & Regression Evidence Pack in DevBrief for session "${sessionId}".`,
              '1. Read the session via devbrief_get_session to review approved invariants and blastRadius.',
              '2. Call devbrief_set_verification_plan (with setPhaseToVerification=true) covering:',
              '   - Happy path + edge cases of the new feature (kind: feature / edge_case)',
              '   - At least 2-3 regression checks linked to blastRadius items (kind: regression)',
              '   - Real DB / API state verification (kind: db_check)',
              '3. Run the services locally, execute browser/API/DB checks, and attach concrete proofs via devbrief_attach_evidence (screenshots, API JSON, query output, logs).',
              '4. Call devbrief_propose_doc_updates and devbrief_upsert_service_card to keep living documentation and Service Cards accurate.',
              '5. Return the DevBrief Verification UI URL.',
            ].join('\n'),
          },
        },
      ],
    })
  );

  return server;
}

export async function runStdioMcpServer(options: McpServerOptions): Promise<void> {
  const server = createDevBriefMcpServer(options);
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
