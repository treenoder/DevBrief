import type {
  DevBriefSession,
  ReviewCategory,
  SessionPhase,
  VerificationKind,
} from './types';

export type Lang = 'en' | 'ru';

export interface GuideStep {
  title: string;
  subtitle: string;
  bullets: string[];
  callout: string;
}

export interface PromptTemplate {
  label: string;
  when: string;
  text: string;
}

export interface Translations {
  // Common
  undo: string;
  cancel: string;
  reset: string;
  edit: string;
  save: string;
  delete: string;
  close: string;
  copied: string;
  copy: string;
  expand: string;
  collapse: string;
  showMore: (n: number) => string;
  showLess: string;
  hideTips: string;
  showTips: string;

  // Sidebar
  liveConnected: string;
  reconnecting: string;
  refreshList: string;
  searchPlaceholder: string;
  noSessionsHint: string;
  deleteConfirm: (id: string) => string;
  deleteSession: string;
  stepsShort: string;
  questionsShort: string;
  reviewShort: string;
  testsShort: string;
  toggleSidebarTip: string;
  phases: Record<SessionPhase, string>;
  phaseDescriptions: Record<SessionPhase, string>;

  // Header & Actions
  phaseLabel: string;
  waitingAgent: string;
  reviewComments: string;
  agentQueueBtn: string;
  copyPromptTitle: string;
  promptCopied: string;
  promptForCursor: string;
  exportReportBtn: string;
  exportReportCopied: string;
  guideBtn: string;
  toggleTheme: string;
  agentWorking: string;
  tabOnboarding: string;
  tabReview: string;
  tabVerification: string;
  newCount: (n: number) => string;

  // Tooltips (Short floating docs on hover)
  tips: {
    promptForCursor: { title: string; desc: string };
    agentQueue: { title: string; desc: string };
    exportReport: { title: string; desc: string };
    guide: { title: string; desc: string };
    langSwitch: { title: string; desc: string };
    themeSwitch: { title: string; desc: string };
    tabOnboarding: { title: string; desc: string };
    tabReview: { title: string; desc: string };
    tabVerification: { title: string; desc: string };
    markUnderstood: { title: string; desc: string };
    explainSimpler: { title: string; desc: string };
    approveInvariant: { title: string; desc: string };
    addInvariant: { title: string; desc: string };
    approveSpec: { title: string; desc: string };
    unapproveSpec: { title: string; desc: string };
    glossarySimpler: { title: string; desc: string };
    verdictOk: { title: string; desc: string };
    verdictAskWhy: { title: string; desc: string };
    verdictFix: { title: string; desc: string };
    resetVerdict: { title: string; desc: string };
    approveBoilerplate: { title: string; desc: string };
    goToVerification: { title: string; desc: string };
    verdictVerified: { title: string; desc: string };
    verdictRecheck: { title: string; desc: string };
    closePbi: { title: string; desc: string };
    reopenPbi: { title: string; desc: string };
    approveDoc: { title: string; desc: string };
    skipDoc: { title: string; desc: string };
    expandDiagram: { title: string; desc: string };
    copyMermaid: { title: string; desc: string };
    cancelFeedback: { title: string; desc: string };
    editFeedback: { title: string; desc: string };
  };

  // Tab Intro Tips
  onboardingTipBanner: string;
  reviewTipBanner: string;
  verificationTipBanner: string;

  // Toast notifications
  toastQuestionQueued: string;
  toastQuestionCancelled: string;
  toastQuestionUpdated: string;
  toastSpecApproved: string;
  toastSpecReverted: string;
  toastVerdictSaved: string;
  toastVerdictReset: string;
  toastInvariantAdded: string;
  toastBoilerplateApproved: string;
  toastCopiedReport: string;
  toastCopiedPrompt: string;

  // Queue Drawer
  queueTitle: string;
  queueSubtitle: string;
  queueEmpty: string;
  queueSectionQuestions: string;
  queueSectionReview: string;
  queueSectionRecheck: string;
  queueSectionDocs: string;
  queueAddGeneralTitle: string;
  queueAddGeneralPlaceholder: string;
  queueAddGeneralBtn: string;
  queuePromptPreview: string;
  queueJumpToTab: string;

  // Guide Modal
  guideModalTitle: string;
  guideModalSubtitle: string;
  guideSteps: GuideStep[];
  guidePromptsTitle: string;
  guidePrompts: PromptTemplate[];
  guideShortcutsTitle: string;
  guideShortcuts: { keys: string; desc: string }[];
  guidePrev: string;
  guideNext: string;
  guideDone: string;

  // Empty welcome
  welcomeTitle: string;
  welcomeDesc: string;
  welcomeSnippet: string;

  // Onboarding
  onboardingEmptyTitle: string;
  onboardingEmptyDesc: string;
  oneScreenMap: string;
  affectedServicesLabel: (n: number) => string;
  businessGoal: string;
  whyNow: string;
  relevantDocs: string;
  openInCursor: string;
  dataFlowTitle: string;
  sideBySide: string;
  asIsBtn: string;
  toBeBtn: string;
  asIsBadge: string;
  toBeBadge: string;
  diagramModalTitle: string;
  termLabel: string;
  explainEvenSimpler: string;
  analogyLabel: string;
  whereUsedLabel: string;
  walkthroughTitle: string;
  walkthroughSubtitle: string;
  understoodProgress: (done: number, total: number, pct: number) => string;
  stepPrefix: (n: number) => string;
  understood: string;
  markUnderstood: string;
  explainSimpler: string;
  causeEffect: string;
  techDetailsAndCode: (n: number) => string;
  askPresets: string[];
  askPlaceholder: string;
  sendQuestion: string;
  yourQuestion: string;
  agentReply: string;
  awaitingCursorReply: string;
  blastRadiusTitle: string;
  addInvariantBtn: string;
  addInvariantServicePh: string;
  addInvariantAreaPh: string;
  addInvariantRulePh: string;
  addInvariantRiskPh: string;
  addedByYouBadge: string;
  approveInvariant: string;
  howItWorksNow: string;
  whatCouldBreak: string;
  invariantRule: string;
  dbOrApiFact: string;
  openQuestionsTitle: string;
  specApprovedBtn: string;
  unapproveSpecBtn: string;
  approveSpecBtn: string;
  noOpenQuestions: string;
  agentDefaultAssumption: string;
  customAnswerPlaceholder: string;
  clearAnswer: string;
  glossaryTitle: (n: number) => string;
  glossaryFilterPlaceholder: string;
  simplerBtn: string;
  explainTermPrompt: (term: string) => string;

  // Review
  reviewEmptyTitle: string;
  reviewEmptyDesc: string;
  filterFocus: (n: number) => string;
  filterStackBridge: string;
  filterAll: (n: number) => string;
  filterBoilerplate: (n: number) => string;
  approveBoilerplateBtn: (n: number) => string;
  expandAllDiffs: string;
  collapseAllDiffs: string;
  approvedProgress: (done: number, total: number) => string;
  goToVerification: string;
  verdictOk: string;
  verdictAskWhy: string;
  verdictFix: string;
  beforeLabel: string;
  afterLabel: string;
  agentDecisionPoint: string;
  stackBridgeLabel: string;
  keyDiff: (n: number) => string;
  openInCursorArrow: string;
  reviewCommentPlaceholder: string;
  saveComment: string;
  agentResolution: string;
  categories: Record<ReviewCategory, string>;

  // Verification
  verificationEmptyTitle: string;
  verificationEmptyDesc: string;
  passedByAgent: (done: number, total: number) => string;
  verifiedByHuman: (done: number, total: number) => string;
  pbiClosed: string;
  reopenPbi: string;
  closePbi: string;
  verdictVerified: string;
  verdictRecheck: string;
  expectedOutcome: string;
  actualOutcome: string;
  beforeShort: string;
  afterShort: string;
  recheckPlaceholder: string;
  sendRecheck: string;
  livingDocsTitle: string;
  appliedDoc: string;
  approveDocUpdate: string;
  skipDoc: string;
  reasonLabel: string;
  verificationKinds: Record<VerificationKind, string>;
}

const EN: Translations = {
  undo: 'Undo',
  cancel: 'Cancel',
  reset: 'Reset',
  edit: 'Edit',
  save: 'Save',
  delete: 'Delete',
  close: 'Close',
  copied: 'Copied!',
  copy: 'Copy',
  expand: 'Expand',
  collapse: 'Collapse',
  showMore: (n) => `+${n} more`,
  showLess: 'Show less',
  hideTips: 'Hide hints',
  showTips: 'Show hints',

  liveConnected: 'Live SSE connected — updates from Cursor appear automatically',
  reconnecting: 'Reconnecting to local DevBrief server...',
  refreshList: 'Refresh sessions',
  searchPlaceholder: 'Search ticket or task...',
  noSessionsHint: 'No sessions yet. Ask your agent to start a task with devbrief, or run devbrief demo.',
  deleteConfirm: (id) => `Delete session ${id}?`,
  deleteSession: 'Delete session',
  stepsShort: 'Steps',
  questionsShort: 'Questions',
  reviewShort: 'Review',
  testsShort: 'Checks',
  toggleSidebarTip: 'Collapse or expand the sessions sidebar for wider diagram and diff reading.',
  phases: {
    onboarding: 'Onboarding',
    spec_approved: 'Spec OK',
    implementing: 'Building',
    review: 'Review',
    verification: 'Verify',
    done: 'Done',
  },
  phaseDescriptions: {
    onboarding: 'Phase 1: Understand the task, diagrams, terms, and Blast Radius before coding.',
    spec_approved: 'Context and invariants approved — agent is clear to implement.',
    implementing: 'Coding agent is actively implementing changes across your workspace.',
    review: 'Phase 2: Decision-first behavioral review of high-risk changes & stack translations.',
    verification: 'Phase 3: Verify feature + regression checks and inspect screenshots/DB proofs.',
    done: 'Task verified and completed.',
  },

  phaseLabel: 'Phase',
  waitingAgent: 'Waiting for agent',
  reviewComments: 'Review items',
  agentQueueBtn: 'Agent Queue',
  copyPromptTitle: 'Copy ready-to-paste handoff prompt for your agent',
  promptCopied: 'Prompt copied!',
  promptForCursor: 'Prompt for Agent',
  exportReportBtn: 'Export MD',
  exportReportCopied: 'Markdown copied!',
  guideBtn: 'Guide',
  toggleTheme: 'Toggle theme',
  agentWorking: 'Agent working:',
  tabOnboarding: '1. Context Onboarding',
  tabReview: '2. Decision-First Review',
  tabVerification: '3. Regressions & Evidence',
  newCount: (n) => `${n} new`,

  tips: {
    promptForCursor: {
      title: 'Copy Handoff Prompt',
      desc: 'Copies a smart 1-line prompt telling your agent to read your queued questions, answers, and review verdicts via devbrief_get_human_feedback.',
    },
    agentQueue: {
      title: 'Pending Agent Queue',
      desc: 'View, edit, or cancel every question, review comment, and re-check waiting for your agent. Nothing is sent automatically until you paste the prompt.',
    },
    exportReport: {
      title: 'Export PR / Issue Summary',
      desc: 'Copies a clean Markdown summary (Overview, Approved Invariants, Key Changes, Verification Evidence) ready to paste into a Pull Request or issue tracker.',
    },
    guide: {
      title: 'Built-in Guide & Mini-Tutorial',
      desc: 'Interactive 5-step walkthrough of how DevBrief + MCP agents work together, plus ready-to-copy prompts and shortcuts.',
    },
    langSwitch: {
      title: 'UI Language (EN / RU)',
      desc: 'Switches all interface labels, tooltips, and generated agent prompts between English and Russian.',
    },
    themeSwitch: {
      title: 'Color Theme',
      desc: 'Toggle between dark and light workbench themes.',
    },
    tabOnboarding: {
      title: 'Phase 1 — Context Onboarding',
      desc: 'Build a clear mental model before code is written: 1-screen map, AS-IS/TO-BE diagrams, bite-sized steps, glossary, and Blast Radius invariants.',
    },
    tabReview: {
      title: 'Phase 2 — Decision-First Review',
      desc: 'Review AI-generated code by behavioral risk and agent choices instead of reading dozens of files alphabetically. Includes cross-stack translations.',
    },
    tabVerification: {
      title: 'Phase 3 — Regressions & Evidence',
      desc: 'Inspect browser screenshots, DB query results, and regression checks proving the feature works and neighboring services did not break.',
    },
    markUnderstood: {
      title: 'Personal Progress Toggle',
      desc: 'Marks this step as understood for your own tracking. Reversible anytime; does not trigger the agent.',
    },
    explainSimpler: {
      title: 'Ask Agent to Explain Simpler',
      desc: 'Queues a clarification question on this step. You can edit or cancel it anytime before prompting the agent.',
    },
    approveInvariant: {
      title: 'Approve Mandatory Invariant',
      desc: 'Confirms this rule MUST NOT break. Your agent reads approved invariants via MCP and verifies them during implementation and regression checks.',
    },
    addInvariant: {
      title: 'Add Your Own Invariant',
      desc: 'Know a subtle edge case the agent missed? Add it here so the agent sees it as a mandatory safeguard.',
    },
    approveSpec: {
      title: 'Approve Context & Unblock Coding',
      desc: 'Marks Phase 1 complete so the agent knows you reviewed the context, answered questions, and approved invariants. Can be undone anytime.',
    },
    unapproveSpec: {
      title: 'Revoke Spec Approval',
      desc: 'Moves the session back to Onboarding if you want to adjust questions or invariants before implementation.',
    },
    glossarySimpler: {
      title: 'Queue Simpler Term Explanation',
      desc: 'Adds a request to the Agent Queue asking the agent to explain this term using a concrete example from your project (cancellable anytime).',
    },
    verdictOk: {
      title: 'Approve Behavioral Change',
      desc: 'Marks this review card as accepted. Click again to reset back to pending.',
    },
    verdictAskWhy: {
      title: 'Ask Why Agent Chose This',
      desc: 'Flags this card for the agent to explain its reasoning or trade-offs without changing code yet. Click again to undo.',
    },
    verdictFix: {
      title: 'Request Code Change',
      desc: 'Adds this card (and your comment) to the agent fix list via devbrief_get_human_feedback. Click again to undo.',
    },
    resetVerdict: {
      title: 'Reset Verdict',
      desc: 'Clears your verdict back to pending and removes this card from the pending Agent Queue.',
    },
    approveBoilerplate: {
      title: 'Bulk-Approve Boilerplate',
      desc: 'Marks all low-risk plumbing/DTO/DI boilerplate cards as approved in one click so you can focus on real logic.',
    },
    goToVerification: {
      title: 'Move to Verification Phase',
      desc: 'Marks review ready and signals the agent to run services, test Blast Radius regressions, and attach evidence.',
    },
    verdictVerified: {
      title: 'Accept Evidence',
      desc: 'Confirms the attached screenshot/SQL/log proves this scenario passes. Click again to reset.',
    },
    verdictRecheck: {
      title: 'Request Re-check / More Evidence',
      desc: 'Queues this scenario back for the agent to re-test or capture an additional edge case. Click again to undo.',
    },
    closePbi: {
      title: 'Mark Task Done',
      desc: 'Marks this DevBrief session as completed. Can be reopened anytime.',
    },
    reopenPbi: {
      title: 'Reopen Session',
      desc: 'Returns the session from Done back to Verification.',
    },
    approveDoc: {
      title: 'Approve Living-Doc Update',
      desc: 'Tells the agent to apply this proposed update to workspace docs/specs so future tasks start with accurate documentation. Click again to undo.',
    },
    skipDoc: {
      title: 'Skip Doc Update',
      desc: 'Marks this documentation suggestion as skipped. Click again to undo.',
    },
    expandDiagram: {
      title: 'Fullscreen Diagram & Zoom',
      desc: 'Opens this Mermaid diagram in a large zoomable modal — ideal for complex multi-service flows.',
    },
    copyMermaid: {
      title: 'Copy Mermaid Source',
      desc: 'Copies the raw Mermaid diagram code to your clipboard (great for pasting into wikis or PRs).',
    },
    cancelFeedback: {
      title: 'Cancel & Remove Request',
      desc: 'Immediately deletes this pending question so it will NOT be sent to the agent.',
    },
    editFeedback: {
      title: 'Edit Question',
      desc: 'Modify the wording of this pending question before the agent reads it.',
    },
  },

  onboardingTipBanner:
    'Goal here: build a clear mental model before code is generated. Read top-to-bottom, click highlighted terms, queue questions on anything fuzzy (cancellable anytime), approve invariants, then hand off to your agent.',
  reviewTipBanner:
    'Goal here: review behavior, contracts, and agent assumptions — not boilerplate. Click any verdict again to undo, leave comments on risky cards, then copy "Prompt for Agent".',
  verificationTipBanner:
    'Goal here: verify concrete proof (screenshots, DB queries, logs) that both the new feature and neighboring Blast Radius areas work cleanly.',

  toastQuestionQueued: 'Question queued for agent (nothing sent yet).',
  toastQuestionCancelled: 'Queued question cancelled.',
  toastQuestionUpdated: 'Question updated.',
  toastSpecApproved: 'Context & spec approved.',
  toastSpecReverted: 'Spec approval revoked — back to Onboarding.',
  toastVerdictSaved: 'Verdict saved.',
  toastVerdictReset: 'Verdict reset to pending.',
  toastInvariantAdded: 'Custom invariant added for agent.',
  toastBoilerplateApproved: 'All boilerplate cards approved.',
  toastCopiedReport: 'Markdown summary copied — ready for your PR or issue tracker!',
  toastCopiedPrompt: 'Handoff prompt copied — paste it into your agent chat.',

  queueTitle: 'Agent Queue & Pending Actions',
  queueSubtitle:
    'Everything listed here stays local until you paste "Prompt for Agent" into chat. Edit or cancel anything freely.',
  queueEmpty: 'Nothing pending for the agent right now. All clear!',
  queueSectionQuestions: 'Queued Questions / Explain Simpler',
  queueSectionReview: 'Review Cards Needing Agent Action',
  queueSectionRecheck: 'Verification Scenarios to Re-check',
  queueSectionDocs: 'Approved Living-Doc Updates',
  queueAddGeneralTitle: 'Add a general question or instruction for the agent',
  queueAddGeneralPlaceholder: 'e.g. Where is the feature flag for this service configured?',
  queueAddGeneralBtn: 'Add to queue',
  queuePromptPreview: 'Handoff prompt preview (will be copied for your agent):',
  queueJumpToTab: 'Open',

  guideModalTitle: 'DevBrief Guide & Mini-Tutorial',
  guideModalSubtitle: 'Master the Human ↔ Web UI ↔ MCP ↔ Agent workflow in 60 seconds',
  guideSteps: [
    {
      title: '1. Zero-blindness loop (Nothing fires behind your back)',
      subtitle: 'Your browser is a safe local control plane.',
      bullets: [
        'Your MCP coding agent writes diagrams, step-by-step explanations, review cards, and screenshots here.',
        'Every click you make (questions, verdicts, invariants) is saved locally and can be edited or undone anytime.',
        'Nothing is sent automatically — when you are ready, click "Prompt for Agent" and paste it in chat.',
      ],
      callout: 'Tip: Click the "Agent Queue" pill in the header at any time (or press Q) to review, edit, or cancel queued items.',
    },
    {
      title: '2. Phase 1 — Incremental Onboarding (Before coding)',
      subtitle: 'Understand the system like a newcomer in 10 minutes instead of guessing.',
      bullets: [
        'Start with the 1-Screen Task Map and click "Expand" on Mermaid diagrams to zoom large flows.',
        'Read Walkthrough steps one by one. Click any highlighted Glossary term for a plain-language definition & mark familiar ones "Known ✓".',
        'Hit "Explain simpler" on confusing steps, check off Blast Radius invariants (or add your own!), and answer Open Questions.',
      ],
      callout: 'Once the picture is clear, click "Approve Context → Allow Implementation".',
    },
    {
      title: '3. Phase 2 — Decision-First Code Review',
      subtitle: 'Stop skimming 60 alphabetical files in an unfamiliar stack.',
      bullets: [
        'The Real Git Diff Coverage Auditor checks whether the agent omitted any modified file and lets you inspect its real git diff inline.',
        'Look for purple "Stack Bridge" callouts — they translate unfamiliar language/framework idioms into a stack you already know.',
        'Click Approve / Ask Why / Request Change (click again to reset), or jump straight to the exact line in your editor.',
      ],
      callout: 'Use "Approve boilerplate" to clear low-risk plumbing cards in one click.',
    },
    {
      title: '4. Phase 3 — Regressions & Evidence Pack',
      subtitle: 'Replace "I hope nothing broke" with concrete visual & DB proof.',
      bullets: [
        'Ping your local services right from the Health Check strip and verify scenarios tied to Blast Radius regressions.',
        'Click any Before/After screenshot to zoom in full-screen; inspect attached DB query results and service logs.',
        'Use "Export MD" or "HTML" to attach a self-contained visual report to your PR or issue tracker!',
      ],
      callout: 'If something looks off, click "Re-check" with a note and your agent will re-run and attach fresh proof.',
    },
    {
      title: '5. Ready-to-copy Agent Prompts & Shortcuts',
      subtitle: 'Copy any starter prompt below directly into your agent chat.',
      bullets: [
        'Use the prompt cheat sheet right below for starting tasks, syncing feedback, generating reviews, and collecting evidence.',
        'Use the Services tab in the sidebar to browse Living Service Cards and your cross-session Workspace Glossary.',
      ],
      callout: 'You can reopen this Guide anytime by pressing "?" or clicking Guide in the header.',
    },
  ],
  guidePromptsTitle: 'Agent Prompt Cheat Sheet (1-Click Copy)',
  guidePrompts: [
    {
      label: 'Phase 0: Start Task Onboarding',
      when: 'When picking up a new ticket or feature',
      text: 'Take task #<ID>. Call devbrief_get_workspace_knowledge and devbrief_scan_workspace, read relevant docs and affected services, create a devbrief session, and build an incremental beginner-friendly onboarding guide, AS-IS/TO-BE Mermaid diagrams, glossary (skipping knownTerms), and Blast Radius invariants. Do NOT edit code yet; share the DevBrief UI link.',
    },
    {
      label: 'Sync Feedback / Continue',
      when: 'After asking questions or approving spec in UI',
      text: 'Call devbrief_get_human_feedback for the current session. Answer all pending questions via devbrief_reply_to_feedback, respect my Open Question answers and approved invariants, and proceed.',
    },
    {
      label: 'Phase 2: Decision-First Review',
      when: 'Right after the agent finishes implementing',
      text: 'Inspect git diffs across modified repos and publish a Decision-First code review in devbrief via devbrief_publish_review. Group by risk/behavior, explicitly call out every assumption you made, add stackBridgeNote for unfamiliar stack idioms, put plumbing under boilerplate, and run devbrief_audit_diff_coverage.',
    },
    {
      label: 'Phase 3: Regression & Evidence Pack',
      when: 'Before opening the PR / closing the ticket',
      text: 'Start affected services locally, run the new feature flow plus regression checks for every approved Blast Radius invariant, and attach browser screenshots + API/DB proofs in devbrief via devbrief_set_verification_plan and devbrief_attach_evidence. Also update docs/service cards via devbrief_propose_doc_updates and devbrief_upsert_service_card.',
    },
  ],
  guideShortcutsTitle: 'Keyboard Shortcuts',
  guideShortcuts: [
    { keys: '1 / 2 / 3', desc: 'Switch between Onboarding, Review, and Verification tabs' },
    { keys: 'Q', desc: 'Open / close the Pending Agent Queue drawer' },
    { keys: 'N', desc: 'Open / close Scratchpad Notes & Activity Timeline' },
    { keys: '[', desc: 'Collapse / expand the left sessions sidebar' },
    { keys: '?', desc: 'Open this Guide & Mini-Tutorial' },
    { keys: 'Esc', desc: 'Close any open modal, lightbox, or drawer' },
  ],
  guidePrev: 'Previous',
  guideNext: 'Next',
  guideDone: 'Got it!',

  welcomeTitle: 'Welcome to DevBrief',
  welcomeDesc:
    'A local MCP-controlled workbench for external AI coding agents. Onboard into complex tasks step-by-step, review changes by behavioral risk, and verify regressions with concrete evidence.',
  welcomeSnippet: `# 1. Initialize agent rules & MCP in your workspace:
devbrief init

# 2. Explore an interactive multi-service demo:
devbrief demo

# 3. In your agent chat:
"Start task #1042 using devbrief — onboard me into the context first"`,

  onboardingEmptyTitle: 'Waiting for agent briefing',
  onboardingEmptyDesc:
    'Ask your agent to populate this session using MCP tools devbrief_set_overview and devbrief_upsert_walkthrough.',
  oneScreenMap: '1-Screen Task Map',
  affectedServicesLabel: (n) => `Affected services (${n})`,
  businessGoal: 'BUSINESS GOAL',
  whyNow: 'CONTEXT / WHY NOW',
  relevantDocs: 'Relevant docs & specs in workspace:',
  openInCursor: 'Open in Editor',
  dataFlowTitle: 'Data & Service Flow (AS-IS → TO-BE)',
  sideBySide: 'Side by side',
  asIsBtn: 'AS-IS',
  toBeBtn: 'TO-BE',
  asIsBadge: 'AS-IS (current)',
  toBeBadge: 'TO-BE (after change)',
  diagramModalTitle: 'Architecture Diagram Viewer',
  termLabel: 'Term',
  explainEvenSimpler: 'Explain even simpler',
  analogyLabel: 'Analogy:',
  whereUsedLabel: 'Where used:',
  walkthroughTitle: 'Incremental Walkthrough (Step by Step)',
  walkthroughSubtitle:
    'Click highlighted glossary terms for definitions. Unclear step? Click "Explain simpler" to queue a question for the agent.',
  understoodProgress: (done, total, pct) => `Understood ${done}/${total} (${pct}%)`,
  stepPrefix: (n) => `Step ${n}`,
  understood: 'Understood',
  markUnderstood: 'Mark understood',
  explainSimpler: 'Explain simpler',
  causeEffect: 'Cause → Effect: ',
  techDetailsAndCode: (n) => `Technical details & code (${n})`,
  askPresets: [
    'Explain simpler like to a newcomer with a concrete analogy',
    'Show a real example payload or database row for this step',
    'Explain how this pattern compares to a more familiar stack',
    'What happens if this service crashes mid-flight?',
  ],
  askPlaceholder: 'What is unclear in this step? The agent will reply right here...',
  sendQuestion: 'Add to Agent Queue',
  yourQuestion: 'Your question:',
  agentReply: 'Agent reply:',
  awaitingCursorReply: 'Queued for agent — click "Prompt for Agent" when ready, or cancel anytime',
  blastRadiusTitle: 'Blast Radius & Invariants — What MUST NOT Break',
  addInvariantBtn: 'Add invariant',
  addInvariantServicePh: 'Service (e.g. services/api-gateway)',
  addInvariantAreaPh: 'Feature / table / job area',
  addInvariantRulePh: 'Invariant rule that MUST NOT break...',
  addInvariantRiskPh: 'What could break if missed? (optional)',
  addedByYouBadge: 'Added by you',
  approveInvariant: 'Approve invariant',
  howItWorksNow: 'HOW IT CURRENTLY WORKS',
  whatCouldBreak: 'WHAT COULD BREAK',
  invariantRule: 'Invariant (must stay true): ',
  dbOrApiFact: 'DB / API fact:',
  openQuestionsTitle: 'Open Questions & Agent Assumptions',
  specApprovedBtn: 'Context & Spec Approved ✓',
  unapproveSpecBtn: 'Revoke',
  approveSpecBtn: 'Approve Context → Allow Implementation',
  noOpenQuestions: 'No ambiguities found — you can approve the context and start implementation.',
  agentDefaultAssumption: 'Agent default assumption:',
  customAnswerPlaceholder: 'Or write your own answer / constraint...',
  clearAnswer: 'Clear',
  glossaryTitle: (n) => `Task Glossary (${n})`,
  glossaryFilterPlaceholder: 'Filter terms...',
  simplerBtn: 'Simpler',
  explainTermPrompt: (term) =>
    `Explain the term "${term}" even more simply using a concrete example from our codebase.`,

  reviewEmptyTitle: 'No decision-first review cards yet',
  reviewEmptyDesc:
    'After implementation, ask your agent to group changes by behavioral impact & risk via devbrief_publish_review.',
  filterFocus: (n) => `Focus (no boilerplate) (${n})`,
  filterStackBridge: 'New Stack Bridge',
  filterAll: (n) => `All (${n})`,
  filterBoilerplate: (n) => `Boilerplate (${n})`,
  approveBoilerplateBtn: (n) => `Approve boilerplate (${n})`,
  expandAllDiffs: 'Expand diffs',
  collapseAllDiffs: 'Collapse diffs',
  approvedProgress: (done, total) => `Approved: ${done}/${total}`,
  goToVerification: 'Proceed to Verification',
  verdictOk: 'Approve',
  verdictAskWhy: 'Ask Why',
  verdictFix: 'Request Change',
  beforeLabel: 'BEFORE',
  afterLabel: 'AFTER',
  agentDecisionPoint: 'Agent decision point (why this approach): ',
  stackBridgeLabel: 'Stack Bridge (mental model translation): ',
  keyDiff: (n) => `Focused diff (${n})`,
  openInCursorArrow: 'Open in Editor →',
  reviewCommentPlaceholder: 'Comment on this card (question or change request for the agent)...',
  saveComment: 'Save comment',
  agentResolution: 'Agent resolution: ',
  categories: {
    contract: 'Contract / API',
    database: 'Database',
    business_logic: 'Business Logic',
    agent_decision: 'Agent Decision',
    new_stack_bridge: 'New Stack Bridge',
    security: 'Security / Auth',
    boilerplate: 'Boilerplate (skippable)',
  },

  verificationEmptyTitle: 'Verification & evidence pack is empty',
  verificationEmptyDesc:
    'Ask your agent to start services locally, verify the feature + Blast Radius regressions, and attach screenshots/SQL/logs via devbrief_set_verification_plan and devbrief_attach_evidence.',
  passedByAgent: (done, total) => `Passed by agent: ${done}/${total}`,
  verifiedByHuman: (done, total) => `Verified by you: ${done}/${total}`,
  pbiClosed: 'Task Completed ✓',
  reopenPbi: 'Reopen',
  closePbi: 'Complete & Close Task',
  verdictVerified: 'Verified',
  verdictRecheck: 'Re-check',
  expectedOutcome: 'EXPECTED OUTCOME',
  actualOutcome: 'ACTUAL OUTCOME',
  beforeShort: 'BEFORE',
  afterShort: 'AFTER',
  recheckPlaceholder: 'Ask the agent to re-check or capture an extra edge case...',
  sendRecheck: 'Request re-check',
  livingDocsTitle: 'Living Documentation Updates (keep workspace specs accurate)',
  appliedDoc: 'Applied ✓',
  approveDocUpdate: 'Approve update',
  skipDoc: 'Skip',
  reasonLabel: 'Reason:',
  verificationKinds: {
    feature: 'New Feature',
    regression: 'Regression (Blast Radius)',
    edge_case: 'Edge Case',
    db_check: 'DB Check',
  },
};

const RU: Translations = {
  undo: 'Отменить',
  cancel: 'Отмена',
  reset: 'Сбросить',
  edit: 'Изменить',
  save: 'Сохранить',
  delete: 'Удалить',
  close: 'Закрыть',
  copied: 'Скопировано!',
  copy: 'Копировать',
  expand: 'Развернуть',
  collapse: 'Свернуть',
  showMore: (n) => `+ещё ${n}`,
  showLess: 'Скрыть',
  hideTips: 'Скрыть подсказки',
  showTips: 'Показать подсказки',

  liveConnected: 'Live SSE подключён — обновления от агента прилетают автоматически',
  reconnecting: 'Переподключение к локальному серверу DevBrief...',
  refreshList: 'Обновить список',
  searchPlaceholder: 'Поиск тикета или задачи...',
  noSessionsHint: 'Сессий пока нет. Попроси агента начать задачу через devbrief или запусти devbrief demo.',
  deleteConfirm: (id) => `Удалить сессию ${id}?`,
  deleteSession: 'Удалить сессию',
  stepsShort: 'Шаги',
  questionsShort: 'Вопросы',
  reviewShort: 'Ревью',
  testsShort: 'Тесты',
  toggleSidebarTip: 'Свернуть или развернуть левую панель сессий, чтобы было шире читать диаграммы и diff.',
  phases: {
    onboarding: 'Погружение',
    spec_approved: 'Спека ОК',
    implementing: 'В работе',
    review: 'Ревью',
    verification: 'Проверка',
    done: 'Готово',
  },
  phaseDescriptions: {
    onboarding: 'Этап 1: Разобраться в задаче, схемах, терминах и Blast Radius до написания кода.',
    spec_approved: 'Контекст и инварианты утверждены — агент может писать код.',
    implementing: 'Агент сейчас реализует изменения в репозиториях.',
    review: 'Этап 2: Смысловое ревью критичных изменений, решений агента и перевода стека.',
    verification: 'Этап 3: Проверка новой фичи, регрессий, скриншотов и данных в БД.',
    done: 'Задача проверена и закрыта.',
  },

  phaseLabel: 'Фаза',
  waitingAgent: 'Ждёт агента',
  reviewComments: 'Замечания ревью',
  agentQueueBtn: 'Очередь агента',
  copyPromptTitle: 'Скопировать готовый промпт передачи агенту',
  promptCopied: 'Промпт скопирован!',
  promptForCursor: 'Промпт для агента',
  exportReportBtn: 'Экспорт MD',
  exportReportCopied: 'Markdown скопирован!',
  guideBtn: 'Гайд',
  toggleTheme: 'Переключить тему',
  agentWorking: 'Агент работает:',
  tabOnboarding: '1. Погружение в контекст',
  tabReview: '2. Смысловое ревью',
  tabVerification: '3. Регрессии и эвиденсы',
  newCount: (n) => `${n} новых`,

  tips: {
    promptForCursor: {
      title: 'Скопировать промпт для агента',
      desc: 'Копирует точный 1-строчный промпт, по которому агент заберёт все твои вопросы, ответы и замечания через devbrief_get_human_feedback.',
    },
    agentQueue: {
      title: 'Очередь действий для агента',
      desc: 'Просмотр, правка и отмена любых вопросов, замечаний ревью и перепроверок. Ничего не уходит агенту само, пока ты не вставишь промпт.',
    },
    exportReport: {
      title: 'Экспорт отчёта для PR / трекера',
      desc: 'Копирует аккуратный Markdown-отчёт (суть задачи, инварианты, ключевые изменения, эвиденсы) — удобно вставить в комментарий тикета или описание PR.',
    },
    guide: {
      title: 'Встроенный гайд и мини-туториал',
      desc: 'Интерактивный разбор процесса DevBrief + MCP за 5 шагов, шпаргалка промптов в 1 клик и горячие клавиши.',
    },
    langSwitch: {
      title: 'Язык интерфейса (EN / RU)',
      desc: 'Мгновенно переключает интерфейс, подсказки и генерируемые промпты между английским и русским.',
    },
    themeSwitch: {
      title: 'Тема оформления',
      desc: 'Переключение между тёмной и светлой темой.',
    },
    tabOnboarding: {
      title: 'Этап 1 — Погружение в контекст',
      desc: 'Собери ясную картину в голове до кода: карта на 1 экран, схемы AS-IS/TO-BE, шаги для новичка, глоссарий и инварианты Blast Radius.',
    },
    tabReview: {
      title: 'Этап 2 — Смысловое ревью',
      desc: 'Ревью по рискам, контрактам и решениям агента вместо чтения десятков файлов по алфавиту. Включает перевод незнакомых стеков.',
    },
    tabVerification: {
      title: 'Этап 3 — Регрессии и эвиденсы',
      desc: 'Проверка конкретных доказательств (скриншоты, SQL, логи), что новая фича работает, а соседние сервисы не сломались.',
    },
    markUnderstood: {
      title: 'Личный прогресс изучения',
      desc: 'Отмечает шаг как понятый только для тебя. Можно снять галочку в любой момент; агенту ничего не отправляется.',
    },
    explainSimpler: {
      title: 'Попросить агента объяснить проще',
      desc: 'Добавляет вопрос по этому шагу в Очередь агента. Его можно отредактировать или отменить в любой момент до передачи агенту.',
    },
    approveInvariant: {
      title: 'Утвердить обязательный инвариант',
      desc: 'Подтверждает правило, которое НЕЛЬЗЯ сломать. Агент заберёт его через MCP и проверит при реализации и регрессиях.',
    },
    addInvariant: {
      title: 'Добавить свой инвариант',
      desc: 'Помнишь скрытый кейс, который агент не заметил? Добавь его сюда, и агент получит его как обязательное ограничение.',
    },
    approveSpec: {
      title: 'Утвердить контекст → разрешить код',
      desc: 'Фиксирует, что ты разобрался в задаче, ответил на вопросы и утвердил инварианты. Можно откатить в любой момент.',
    },
    unapproveSpec: {
      title: 'Откатить утверждение спеки',
      desc: 'Возвращает сессию обратно в Погружение, если нужно доуточнить вопросы или инварианты.',
    },
    glossarySimpler: {
      title: 'Запросить более простое объяснение термина',
      desc: 'Кладёт запрос в Очередь агента (можно сразу нажать «Отменить» в уведомлении или удалить в Очереди агента).',
    },
    verdictOk: {
      title: 'Одобрить изменение',
      desc: 'Отмечает карточку ревью как принятую. Повторный клик сбрасывает статус.',
    },
    verdictAskWhy: {
      title: 'Спросить агента «почему так?»',
      desc: 'Помечает карточку, чтобы агент объяснил выбор решения без правки кода. Повторный клик отменяет.',
    },
    verdictFix: {
      title: 'Попросить исправить',
      desc: 'Добавляет карточку (и твой комментарий) в список правок для агента. Повторный клик отменяет.',
    },
    resetVerdict: {
      title: 'Сбросить вердикт',
      desc: 'Возвращает карточку в состояние ожидания и убирает из Очереди агента.',
    },
    approveBoilerplate: {
      title: 'Одобрить весь бойлерплейт',
      desc: 'В 1 клик одобряет все низкорисковые карточки обвязки (DTO/DI/маппинги), чтобы не тратить на них время.',
    },
    goToVerification: {
      title: 'Перейти к проверке и эвиденсам',
      desc: 'Переводит задачу в фазу проверки, чтобы агент поднял сервисы, прогнал регрессии и приложил скриншоты.',
    },
    verdictVerified: {
      title: 'Принять эвиденс',
      desc: 'Подтверждает, что скриншот/SQL/лог доказывают корректную работу сценария. Повторный клик сбрасывает.',
    },
    verdictRecheck: {
      title: 'Отправить на перепроверку',
      desc: 'Возвращает сценарий в Очередь агента, чтобы перепроверить или доснять кейс. Повторный клик отменяет.',
    },
    closePbi: {
      title: 'Закрыть задачу',
      desc: 'Отмечает сессию как завершённую. Всегда можно переоткрыть обратно.',
    },
    reopenPbi: {
      title: 'Переоткрыть сессию',
      desc: 'Возвращает задачу из статуса «Готово» обратно в проверку.',
    },
    approveDoc: {
      title: 'Согласовать обновление дока',
      desc: 'Даёт агенту добро обновить документацию проекта, чтобы в следующих задачах доки не врали. Повторный клик отменяет.',
    },
    skipDoc: {
      title: 'Пропустить обновление дока',
      desc: 'Агент не будет трогать этот документ. Повторный клик отменяет.',
    },
    expandDiagram: {
      title: 'Развернуть диаграмму и зум',
      desc: 'Открывает Mermaid-схему на весь экран с масштабированием — удобно для крупных систем.',
    },
    copyMermaid: {
      title: 'Скопировать код Mermaid',
      desc: 'Копирует исходник диаграммы в буфер обмена (можно вставить в Wiki или PR).',
    },
    cancelFeedback: {
      title: 'Отменить и удалить запрос',
      desc: 'Мгновенно удаляет этот вопрос из очереди — агент его не получит.',
    },
    editFeedback: {
      title: 'Редактировать вопрос',
      desc: 'Поправить формулировку вопроса до того, как его прочитает агент.',
    },
  },

  onboardingTipBanner:
    'Цель вкладки: собрать ясную картину задачи до генерации кода. Иди сверху вниз, кликай термины, задавай вопросы «Объясни проще» (всё можно отменить), отмечай инварианты и передавай агенту.',
  reviewTipBanner:
    'Цель вкладки: проверить поведение, контракты и решения агента, не утонув в бойлерплейте. Повторный клик по вердикту отменяет его.',
  verificationTipBanner:
    'Цель вкладки: увидеть реальные доказательства (скриншоты, строки БД, логи), что новая фича работает, а соседние сервисы из Blast Radius не сломались.',

  toastQuestionQueued: 'Вопрос добавлен в Очередь агента (ещё ничего не отправлено).',
  toastQuestionCancelled: 'Вопрос из очереди отменён.',
  toastQuestionUpdated: 'Текст вопроса обновлён.',
  toastSpecApproved: 'Контекст и спека утверждены.',
  toastSpecReverted: 'Утверждение спеки отменено — возврат в Погружение.',
  toastVerdictSaved: 'Вердикт сохранён.',
  toastVerdictReset: 'Вердикт сброшен.',
  toastInvariantAdded: 'Твой инвариант добавлен для агента.',
  toastBoilerplateApproved: 'Весь бойлерплейт одобрен.',
  toastCopiedReport: 'Markdown-отчёт скопирован — можно вставлять в PR или трекер!',
  toastCopiedPrompt: 'Промпт скопирован — вставь его в чат агента.',

  queueTitle: 'Очередь агента и ожидающие действия',
  queueSubtitle:
    'Всё из этого списка хранится локально и не уходит агенту само, пока ты не вставишь «Промпт для агента». Любой пункт можно изменить или отменить.',
  queueEmpty: 'Очередь для агента пуста — ничего не ждёт отправки!',
  queueSectionQuestions: 'Вопросы / «Объясни проще»',
  queueSectionReview: 'Карточки ревью, требующие внимания агента',
  queueSectionRecheck: 'Сценарии на перепроверку',
  queueSectionDocs: 'Согласованные обновления документации',
  queueAddGeneralTitle: 'Добавить общий вопрос или инструкцию агенту',
  queueAddGeneralPlaceholder: 'Например: Где настраивается feature flag для этого сервиса?',
  queueAddGeneralBtn: 'Добавить в очередь',
  queuePromptPreview: 'Превью промпта (будет скопирован для агента):',
  queueJumpToTab: 'Перейти',

  guideModalTitle: 'Встроенный гайд и мини-туториал DevBrief',
  guideModalSubtitle: 'Как работает связка «Человек ↔ Web UI ↔ MCP ↔ Агент» за 60 секунд',
  guideSteps: [
    {
      title: '1. Полный контроль (ничего не уходит агенту само)',
      subtitle: 'Браузер — твой безопасный локальный пульт управления.',
      bullets: [
        'Агент наполняет этот интерфейс схемами, шагами, карточками ревью и скриншотами через MCP.',
        'Любой твой клик (вопросы, вердикты, инварианты) сохраняется локально и его можно отменить или отредактировать.',
        'Агент ничего не делает сам: когда будешь готов — жми «Промпт для агента» и вставляй в чат.',
      ],
      callout: 'Подсказка: в любой момент открой «Очередь агента» в шапке (клавиша Q), чтобы посмотреть, поправить или отменить отложенные вопросы.',
    },
    {
      title: '2. Этап 1 — Порционное погружение (до кода)',
      subtitle: 'Пойми задачу как новичок за 10 минут вместо работы вслепую.',
      bullets: [
        'Изучи «Карту задачи на 1 экран» и жми «Развернуть» на Mermaid-схемах, если сервисов много.',
        'Читай шаги по порядку. Кликай на термины глоссария — получишь простое объяснение, а знакомые отмечай «Знаю ✓».',
        'На непонятных местах жми «Объясни проще», утверждай инварианты в Blast Radius (или добавляй свои!) и отвечай на Open Questions.',
      ],
      callout: 'Когда картина ясна — жми «Утвердить контекст → разрешить код».',
    },
    {
      title: '3. Этап 2 — Смысловое ревью кода',
      subtitle: 'Хватит читать 60 файлов по алфавиту на незнакомом стеке.',
      bullets: [
        'Аудитор покрытия git diff проверяет, не пропустил ли агент какой-то изменённый файл, и даёт открыть реальный diff прямо в UI.',
        'Фиолетовые блоки «Перевод на знакомый стек» переводят идиомы нового языка/фреймворка в привычную ментальную модель.',
        'Ставь «Ок» / «Почему так?» / «Исправить» (повторный клик отменяет) или открывай нужную строку прямо в редакторе.',
      ],
      callout: 'Кнопка «Одобрить бойлерплейт» закрывает всю рутинную обвязку в 1 клик.',
    },
    {
      title: '4. Этап 3 — Регрессии и эвиденсы',
      subtitle: 'Вместо «надеюсь, ничего не сломали» — конкретные доказательства.',
      bullets: [
        'Пингуй локальные сервисы прямо из панели Health Check и проверяй регрессии из Blast Radius.',
        'Кликай на скриншоты «ДО / ПОСЛЕ» для увеличения, проверяй реальные строки из БД и логи.',
        'Жми «Экспорт MD» или «HTML», чтобы прикрепить готовый визуальный отчёт к PR или тикету!',
      ],
      callout: 'Если кейс не убедил — жми «Перепроверить» с комментарием, и агент доснимет доказательства.',
    },
    {
      title: '5. Шпаргалка промптов и горячие клавиши',
      subtitle: 'Копируй готовые команды в чат агента одним кликом.',
      bullets: [
        'Ниже собраны 4 базовых промпта на все этапы задачи — от старта до сбора эвиденсов.',
        'Вкладка «Сервисы» в сайдбаре хранит живые паспорта сервисов и сквозной глоссарий между задачами.',
      ],
      callout: 'Этот гайд всегда доступен по кнопке «Гайд» в шапке или клавише «?».',
    },
  ],
  guidePromptsTitle: 'Шпаргалка промптов (копирование в 1 клик)',
  guidePrompts: [
    {
      label: 'Этап 0: Старт задачи и погружение',
      when: 'Когда берёшь новый тикет или фичу',
      text: 'Возьми задачу #<ID>. Вызови devbrief_get_workspace_knowledge и devbrief_scan_workspace, изучи доки и затронутые сервисы, создай сессию в devbrief и сделай порционное погружение как для новичка: карту, схемы AS-IS/TO-BE (Mermaid), глоссарий (пропуская knownTerms) и Blast Radius с инвариантами. Код пока не пиши, дай ссылку на UI.',
    },
    {
      label: 'Забрать фидбек / продолжить',
      when: 'После вопросов, ответов или утверждения спеки в UI',
      text: 'Вызови devbrief_get_human_feedback для текущей сессии. Ответь на все ожидающие вопросы через devbrief_reply_to_feedback, учти мои ответы на Open Questions и утверждённые инварианты, и продолжай.',
    },
    {
      label: 'Этап 2: Смысловое ревью',
      when: 'Сразу после того как агент дописал код',
      text: 'Проанализируй git diff по изменённым файлам и опубликуй смысловое ревью в devbrief через devbrief_publish_review. Раздели по рискам и поведению, явно выдели все свои допущения, для незнакомого стека добавь stackBridgeNote, обвязку вынеси в boilerplate и проверь покрытие через devbrief_audit_diff_coverage.',
    },
    {
      label: 'Этап 3: Регрессии и эвиденсы',
      when: 'Перед открытием PR / закрытием тикета',
      text: 'Подними затронутые сервисы локально, прогони сценарий фичи и регрессии по всем утверждённым инвариантам Blast Radius, приложи скриншоты браузера и API/БД-проверки в devbrief через devbrief_set_verification_plan и devbrief_attach_evidence. Обнови доки и паспорта через devbrief_propose_doc_updates и devbrief_upsert_service_card.',
    },
  ],
  guideShortcutsTitle: 'Горячие клавиши',
  guideShortcuts: [
    { keys: '1 / 2 / 3', desc: 'Переключение вкладок: Погружение, Ревью, Проверки' },
    { keys: 'Q', desc: 'Открыть / закрыть панель «Очередь агента»' },
    { keys: 'N', desc: 'Открыть / закрыть блокнот «Заметки и таймлайн»' },
    { keys: '[', desc: 'Свернуть / развернуть левую панель сессий' },
    { keys: '?', desc: 'Открыть этот гайд и мини-туториал' },
    { keys: 'Esc', desc: 'Закрыть любое открытое окно, зум или панель' },
  ],
  guidePrev: 'Назад',
  guideNext: 'Далее',
  guideDone: 'Понятно!',

  welcomeTitle: 'Добро пожаловать в DevBrief',
  welcomeDesc:
    'Локальное рабочее пространство, которым полностью управляют внешние ИИ-агенты через MCP. Помогает порционно погружаться в контекст задачи, ревьюить решения по смыслу и контролировать регрессии с эвиденсами.',
  welcomeSnippet: `# 1. Инициализировать правила и MCP в проекте:
devbrief init

# 2. Посмотреть интерактивное демо:
devbrief demo

# 3. В чате агента:
"Начни задачу #1042 через devbrief — сначала погрузи меня в контекст"`,

  onboardingEmptyTitle: 'Ожидаем брифинг от агента',
  onboardingEmptyDesc:
    'Попроси агента наполнить эту сессию через MCP-тулы devbrief_set_overview и devbrief_upsert_walkthrough.',
  oneScreenMap: 'Карта задачи на 1 экран',
  affectedServicesLabel: (n) => `Затронутые сервисы (${n})`,
  businessGoal: 'ЗАЧЕМ ЭТО БИЗНЕСУ',
  whyNow: 'КОНТЕКСТ / ПОЧЕМУ СЕЙЧАС',
  relevantDocs: 'Релевантные спеки и доки проекта:',
  openInCursor: 'Открыть в редакторе',
  dataFlowTitle: 'Схема потоков данных (AS-IS → TO-BE)',
  sideBySide: 'Рядом',
  asIsBtn: 'Как сейчас',
  toBeBtn: 'Как станет',
  asIsBadge: 'AS-IS (сейчас)',
  toBeBadge: 'TO-BE (после изменений)',
  diagramModalTitle: 'Просмотр архитектурной схемы',
  termLabel: 'Термин',
  explainEvenSimpler: 'Объясни ещё проще',
  analogyLabel: 'Аналогия:',
  whereUsedLabel: 'Где встречается:',
  walkthroughTitle: 'Порционное погружение (шаг за шагом)',
  walkthroughSubtitle:
    'Кликай на подсвеченные термины. Если шаг неясен — жми «Объясни проще», вопрос попадёт в Очередь агента (можно отменить в любой момент).',
  understoodProgress: (done, total, pct) => `Понято ${done} из ${total} (${pct}%)`,
  stepPrefix: (n) => `Шаг ${n}`,
  understood: 'Понятно',
  markUnderstood: 'Отметить понятым',
  explainSimpler: 'Объясни проще',
  causeEffect: 'Причина → Следствие: ',
  techDetailsAndCode: (n) => `Технические детали и код (${n})`,
  askPresets: [
    'Объясни проще, как новичку, с простой аналогией',
    'Покажи пример реального payload или строки из БД для этого шага',
    'Объясни этот паттерн через аналогию с более знакомым стеком',
    'Что случится, если этот сервис упадёт посередине?',
  ],
  askPlaceholder: 'Что именно непонятно в этом шаге? Агент ответит прямо сюда...',
  sendQuestion: 'В очередь агента',
  yourQuestion: 'Твой вопрос:',
  agentReply: 'Ответ агента:',
  awaitingCursorReply: 'В очереди для агента — нажми «Промпт для агента» когда будешь готов, или отмени',
  blastRadiusTitle: 'Зона риска (Blast Radius) и инварианты — что НЕЛЬЗЯ сломать',
  addInvariantBtn: 'Добавить инвариант',
  addInvariantServicePh: 'Сервис (напр. services/api-gateway)',
  addInvariantAreaPh: 'Фича / таблица / джоб',
  addInvariantRulePh: 'Инвариант — правило, которое НЕЛЬЗЯ сломать...',
  addInvariantRiskPh: 'Что может сломаться, если забыть? (опционально)',
  addedByYouBadge: 'Добавлено тобой',
  approveInvariant: 'Утвердить инвариант',
  howItWorksNow: 'КАК РАБОТАЕТ СЕЙЧАС',
  whatCouldBreak: 'ЧТО МОЖЕТ СЛОМАТЬСЯ',
  invariantRule: 'Инвариант (обязательное правило): ',
  dbOrApiFact: 'Факт из БД/API:',
  openQuestionsTitle: 'Открытые вопросы и допущения агента',
  specApprovedBtn: 'Контекст и спека утверждены ✓',
  unapproveSpecBtn: 'Откатить',
  approveSpecBtn: 'Утвердить контекст → разрешить агенту писать код',
  noOpenQuestions: 'Неоднозначностей не найдено — можно утверждать контекст и переходить к реализации.',
  agentDefaultAssumption: 'Допущение агента по умолчанию:',
  customAnswerPlaceholder: 'Или напиши свой ответ / уточнение...',
  clearAnswer: 'Очистить',
  glossaryTitle: (n) => `Словарь терминов этой задачи (${n})`,
  glossaryFilterPlaceholder: 'Фильтр по терминам...',
  simplerBtn: 'Ещё проще',
  explainTermPrompt: (term) =>
    `Объясни термин "${term}" ещё проще, на конкретном примере из нашего проекта.`,

  reviewEmptyTitle: 'Карточек смыслового ревью пока нет',
  reviewEmptyDesc:
    'После реализации попроси агента сгруппировать изменения по смыслу и рискам через devbrief_publish_review.',
  filterFocus: (n) => `Важное (без бойлерплейта) (${n})`,
  filterStackBridge: 'Перевод нового стека',
  filterAll: (n) => `Все (${n})`,
  filterBoilerplate: (n) => `Бойлерплейт (${n})`,
  approveBoilerplateBtn: (n) => `Одобрить бойлерплейт (${n})`,
  expandAllDiffs: 'Развернуть diff',
  collapseAllDiffs: 'Свернуть diff',
  approvedProgress: (done, total) => `Одобрено: ${done}/${total}`,
  goToVerification: 'Перейти к проверкам',
  verdictOk: 'Ок',
  verdictAskWhy: 'Почему так?',
  verdictFix: 'Исправить',
  beforeLabel: 'БЫЛО',
  afterLabel: 'СТАЛО',
  agentDecisionPoint: 'Точка решения агента (почему так): ',
  stackBridgeLabel: 'Перевод на знакомый стек (ментальная модель): ',
  keyDiff: (n) => `Ключевой diff (${n})`,
  openInCursorArrow: 'Открыть в редакторе →',
  reviewCommentPlaceholder: 'Комментарий к этой карточке (вопрос агенту или что поправить)...',
  saveComment: 'Сохранить коммент',
  agentResolution: 'Ответ / правка агента: ',
  categories: {
    contract: 'Контракт / API',
    database: 'База данных',
    business_logic: 'Бизнес-логика',
    agent_decision: 'Решение агента',
    new_stack_bridge: 'Новый стек (перевод)',
    security: 'Безопасность / Права',
    boilerplate: 'Бойлерплейт (можно пропустить)',
  },

  verificationEmptyTitle: 'Пакет проверок и эвиденсов пока пуст',
  verificationEmptyDesc:
    'Попроси агента поднять сервисы локально, прогнать фичу и регрессии из Blast Radius и приложить скриншоты/SQL/логи через devbrief_set_verification_plan и devbrief_attach_evidence.',
  passedByAgent: (done, total) => `Пройдено агентом: ${done}/${total}`,
  verifiedByHuman: (done, total) => `Принято тобой: ${done}/${total}`,
  pbiClosed: 'Задача закрыта ✓',
  reopenPbi: 'Переоткрыть',
  closePbi: 'Завершить и закрыть задачу',
  verdictVerified: 'Принято',
  verdictRecheck: 'Перепроверить',
  expectedOutcome: 'ОЖИДАЕМЫЙ РЕЗУЛЬТАТ',
  actualOutcome: 'ФАКТИЧЕСКИЙ РЕЗУЛЬТАТ',
  beforeShort: 'ДО',
  afterShort: 'ПОСЛЕ',
  recheckPlaceholder: 'Что ещё проверить или какой кейс доснять агенту...',
  sendRecheck: 'На перепроверку',
  livingDocsTitle: 'Обновление живой документации (чтобы не терять контекст в будущих задачах)',
  appliedDoc: 'Применено ✓',
  approveDocUpdate: 'Обновить док',
  skipDoc: 'Пропустить',
  reasonLabel: 'Причина:',
  verificationKinds: {
    feature: 'Новая фича',
    regression: 'Регрессия (Blast Radius)',
    edge_case: 'Граничный случай',
    db_check: 'Проверка БД',
  },
};

export function getTranslations(lang: Lang): Translations {
  return lang === 'ru' ? RU : EN;
}

export function buildLocalizedCursorPrompt(session: DevBriefSession, lang: Lang): string {
  const pendingFb = session.feedback.filter((f) => f.status === 'pending').length;
  const reviewActions = session.reviewCards.filter(
    (c) => c.humanVerdict === 'request_change' || c.humanVerdict === 'ask_why'
  ).length;
  const rechecks = session.verificationScenarios.filter((v) => v.humanVerdict === 'recheck').length;
  const approvedDocs = session.docUpdates.filter((d) => d.status === 'approved').length;

  if (lang === 'ru') {
    const parts: string[] = [];
    if (pendingFb > 0) parts.push(`${pendingFb} вопрос(ов) на объяснение`);
    if (reviewActions > 0) parts.push(`${reviewActions} замечаний по ревью`);
    if (rechecks > 0) parts.push(`${rechecks} сценариев на перепроверку`);
    if (approvedDocs > 0) parts.push(`${approvedDocs} согласованных обновлений доков`);

    if (parts.length > 0) {
      return `Вызови devbrief_get_human_feedback для сессии "${session.id}" — там ${parts.join(', ')}. Ответь на вопросы через devbrief_reply_to_feedback и отработай замечания.`;
    }
    if (session.phase === 'spec_approved') {
      return `Контекст и инварианты в DevBrief для сессии "${session.id}" утверждены. Вызови devbrief_get_human_feedback, учти мои ответы и приступай к реализации. После реализации подготовь смысловое ревью через devbrief_publish_review.`;
    }
    if (session.phase === 'verification') {
      return `Собери/обнови матрицу проверок и эвиденсы (скриншоты, API/БД) в DevBrief для сессии "${session.id}" через devbrief_set_verification_plan и devbrief_attach_evidence.`;
    }
    return `Вызови devbrief_get_human_feedback для сессии "${session.id}" и продолжи работу с учётом текущего состояния.`;
  }

  const parts: string[] = [];
  if (pendingFb > 0) parts.push(`${pendingFb} clarification question(s)`);
  if (reviewActions > 0) parts.push(`${reviewActions} review action item(s)`);
  if (rechecks > 0) parts.push(`${rechecks} verification re-check(s)`);
  if (approvedDocs > 0) parts.push(`${approvedDocs} approved doc update(s)`);

  if (parts.length > 0) {
    return `Call devbrief_get_human_feedback for session "${session.id}" — there are ${parts.join(', ')}. Reply to questions via devbrief_reply_to_feedback and address all feedback.`;
  }
  if (session.phase === 'spec_approved') {
    return `Context and invariants in DevBrief for session "${session.id}" are approved. Call devbrief_get_human_feedback, apply my answers, and start implementing. Once done, publish a decision-first review via devbrief_publish_review.`;
  }
  if (session.phase === 'verification') {
    return `Update the verification matrix and attach concrete evidence (screenshots, API/DB proofs) in DevBrief for session "${session.id}" via devbrief_set_verification_plan and devbrief_attach_evidence.`;
  }
  return `Call devbrief_get_human_feedback for session "${session.id}" and continue from the current state.`;
}
