export type SessionPhase =
  | 'onboarding'
  | 'spec_approved'
  | 'implementing'
  | 'review'
  | 'verification'
  | 'done';

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low';

export interface CodeRef {
  path: string;
  startLine?: number;
  endLine?: number;
  symbol?: string;
  note?: string;
}

export interface Overview {
  tldr: string;
  businessGoal: string;
  whyNow?: string;
  affectedServices: string[];
  relevantDocs: CodeRef[];
  asIsMermaid?: string;
  toBeMermaid?: string;
  updatedAt: string;
}

export interface WalkthroughStep {
  id: string;
  order: number;
  title: string;
  service?: string;
  simpleExplanation: string;
  whyItMatters?: string;
  technicalDetails?: string;
  codeRefs: CodeRef[];
  relatedTerms: string[];
  humanUnderstood: boolean;
}

export interface GlossaryTerm {
  term: string;
  shortDef: string;
  beginnerExplanation: string;
  analogy?: string;
  whereUsed?: string;
  codeRef?: CodeRef;
}

export interface BlastRadiusItem {
  id: string;
  service: string;
  area: string;
  riskLevel: RiskLevel;
  howItCurrentlyWorks: string;
  whatCouldBreak: string;
  invariant: string;
  dbOrApiEvidence?: string;
  codeRefs: CodeRef[];
  humanApproved: boolean;
  humanNote?: string;
  addedByHuman?: boolean;
}

export interface OpenQuestion {
  id: string;
  question: string;
  context?: string;
  agentDefaultAssumption: string;
  options?: string[];
  impact?: string;
  humanAnswer?: string;
  answeredAt?: string;
}

export type FeedbackTargetType =
  | 'walkthrough'
  | 'glossary'
  | 'blast_radius'
  | 'review'
  | 'verification'
  | 'general';

export type FeedbackKind =
  | 'explain_simpler'
  | 'question'
  | 'change_request'
  | 'recheck'
  | 'note';

export interface HumanFeedbackItem {
  id: string;
  targetType: FeedbackTargetType;
  targetId?: string;
  targetLabel?: string;
  kind: FeedbackKind;
  message: string;
  createdAt: string;
  status: 'pending' | 'answered' | 'resolved';
  agentReply?: string;
  repliedAt?: string;
}

export interface DiffSnippet {
  filePath: string;
  startLine?: number;
  language?: string;
  snippet: string;
}

export type ReviewCategory =
  | 'contract'
  | 'database'
  | 'business_logic'
  | 'agent_decision'
  | 'new_stack_bridge'
  | 'security'
  | 'boilerplate';

export interface ReviewCard {
  id: string;
  title: string;
  category: ReviewCategory;
  risk: RiskLevel;
  service?: string;
  stack?: string;
  summary: string;
  beforeBehavior?: string;
  afterBehavior: string;
  whyAgentChoseThis?: string;
  stackBridgeNote?: string;
  diffs: DiffSnippet[];
  codeRefs: CodeRef[];
  humanVerdict: 'pending' | 'approved' | 'ask_why' | 'request_change';
  humanComment?: string;
  agentResolution?: string;
  updatedAt: string;
}

export type EvidenceKind =
  | 'screenshot'
  | 'api_response'
  | 'db_query'
  | 'log'
  | 'before_after'
  | 'note';

export interface EvidenceItem {
  id: string;
  kind: EvidenceKind;
  title: string;
  description?: string;
  content?: string;
  assetFile?: string;
  beforeAssetFile?: string;
  createdAt: string;
}

export type VerificationKind = 'feature' | 'regression' | 'edge_case' | 'db_check';
export type VerificationStatus = 'pending' | 'passed' | 'failed' | 'blocked';

export interface VerificationScenario {
  id: string;
  title: string;
  kind: VerificationKind;
  service?: string;
  steps: string[];
  expectedOutcome: string;
  actualOutcome?: string;
  status: VerificationStatus;
  linkedBlastRadiusId?: string;
  evidence: EvidenceItem[];
  humanVerdict: 'pending' | 'verified' | 'recheck';
  humanComment?: string;
  updatedAt: string;
}

export interface DocUpdateProposal {
  id: string;
  docPath: string;
  section?: string;
  reason: string;
  proposedChange: string;
  status: 'proposed' | 'approved' | 'skipped' | 'applied';
}

export interface DevBriefSession {
  id: string;
  title: string;
  pbiId?: string;
  pbiUrl?: string;
  workspacePath?: string;
  phase: SessionPhase;
  agentActivity?: string;
  createdAt: string;
  updatedAt: string;
  specApprovedAt?: string;
  reviewApprovedAt?: string;
  overview?: Overview;
  walkthrough: WalkthroughStep[];
  glossary: GlossaryTerm[];
  blastRadius: BlastRadiusItem[];
  openQuestions: OpenQuestion[];
  reviewCards: ReviewCard[];
  verificationScenarios: VerificationScenario[];
  docUpdates: DocUpdateProposal[];
  feedback: HumanFeedbackItem[];
}

export interface SessionSummary {
  id: string;
  title: string;
  pbiId?: string;
  workspacePath?: string;
  phase: SessionPhase;
  agentActivity?: string;
  updatedAt: string;
  counts: {
    walkthroughTotal: number;
    walkthroughUnderstood: number;
    openQuestionsUnanswered: number;
    pendingFeedback: number;
    reviewPending: number;
    reviewChangeRequests: number;
    verificationPassed: number;
    verificationTotal: number;
  };
}
