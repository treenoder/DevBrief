import type {
  CodeRef,
  DevBriefSession,
  DiffCoverageReport,
  FeedbackKind,
  FeedbackTargetType,
  HealthCheckResult,
  RiskLevel,
  ServiceCard,
  SessionSummary,
  WorkspaceGlossaryEntry,
} from './types';

async function jsonFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export interface DevBriefConfig {
  workItemUrlTemplate?: string;
  workItemLabel?: string;
}

export const api = {
  getConfig: () => jsonFetch<DevBriefConfig>('/api/config'),

  saveConfig: (payload: DevBriefConfig) =>
    jsonFetch<DevBriefConfig>('/api/config', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listSessions: () => jsonFetch<{ dataDir: string; sessions: SessionSummary[] }>('/api/sessions'),

  getSession: (id: string) => jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(id)}`),

  updateSessionMeta: (
    sessionId: string,
    payload: { pbiUrl?: string | null; pbiId?: string; title?: string }
  ) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/meta`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteSession: (id: string) =>
    jsonFetch<{ ok: boolean }>(`/api/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  toggleWalkthrough: (sessionId: string, stepId: string, understood: boolean) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/walkthrough/toggle`, {
      method: 'POST',
      body: JSON.stringify({ stepId, understood }),
    }),

  updateBlastRadius: (
    sessionId: string,
    payload: { id: string; humanApproved?: boolean; humanNote?: string; invariant?: string }
  ) =>
    jsonFetch<DevBriefSession>(
      `/api/sessions/${encodeURIComponent(sessionId)}/blast-radius/update`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  addBlastRadius: (
    sessionId: string,
    payload: {
      service: string;
      area: string;
      riskLevel?: RiskLevel;
      invariant: string;
      whatCouldBreak?: string;
    }
  ) =>
    jsonFetch<DevBriefSession>(
      `/api/sessions/${encodeURIComponent(sessionId)}/blast-radius/add`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  deleteBlastRadius: (sessionId: string, itemId: string) =>
    jsonFetch<DevBriefSession>(
      `/api/sessions/${encodeURIComponent(sessionId)}/blast-radius/${encodeURIComponent(itemId)}`,
      { method: 'DELETE' }
    ),

  answerOpenQuestion: (sessionId: string, id: string, answer: string) =>
    jsonFetch<DevBriefSession>(
      `/api/sessions/${encodeURIComponent(sessionId)}/open-questions/answer`,
      {
        method: 'POST',
        body: JSON.stringify({ id, answer }),
      }
    ),

  clearOpenQuestion: (sessionId: string, id: string) =>
    jsonFetch<DevBriefSession>(
      `/api/sessions/${encodeURIComponent(sessionId)}/open-questions/clear`,
      {
        method: 'POST',
        body: JSON.stringify({ id }),
      }
    ),

  submitFeedback: (
    sessionId: string,
    payload: {
      targetType: FeedbackTargetType;
      targetId?: string;
      targetLabel?: string;
      kind: FeedbackKind;
      message: string;
    }
  ) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/feedback`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteFeedback: (sessionId: string, feedbackId: string) =>
    jsonFetch<DevBriefSession>(
      `/api/sessions/${encodeURIComponent(sessionId)}/feedback/${encodeURIComponent(feedbackId)}`,
      { method: 'DELETE' }
    ),

  updateFeedback: (
    sessionId: string,
    feedbackId: string,
    payload: { message?: string; status?: 'pending' | 'answered' | 'resolved' }
  ) =>
    jsonFetch<DevBriefSession>(
      `/api/sessions/${encodeURIComponent(sessionId)}/feedback/${encodeURIComponent(feedbackId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  resolveFeedback: (sessionId: string, feedbackId: string) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/feedback/resolve`, {
      method: 'POST',
      body: JSON.stringify({ feedbackId }),
    }),

  approveSpec: (sessionId: string) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/approve-spec`, {
      method: 'POST',
    }),

  unapproveSpec: (sessionId: string) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/unapprove-spec`, {
      method: 'POST',
    }),

  setReviewVerdict: (
    sessionId: string,
    cardId: string,
    verdict: 'pending' | 'approved' | 'ask_why' | 'request_change',
    comment?: string
  ) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/review/verdict`, {
      method: 'POST',
      body: JSON.stringify({ cardId, verdict, comment }),
    }),

  approveBoilerplate: (sessionId: string) =>
    jsonFetch<DevBriefSession>(
      `/api/sessions/${encodeURIComponent(sessionId)}/review/approve-boilerplate`,
      { method: 'POST' }
    ),

  approveReview: (sessionId: string) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/approve-review`, {
      method: 'POST',
    }),

  setVerificationVerdict: (
    sessionId: string,
    scenarioId: string,
    verdict: 'pending' | 'verified' | 'recheck',
    comment?: string
  ) =>
    jsonFetch<DevBriefSession>(
      `/api/sessions/${encodeURIComponent(sessionId)}/verification/verdict`,
      {
        method: 'POST',
        body: JSON.stringify({ scenarioId, verdict, comment }),
      }
    ),

  setDocUpdateStatus: (
    sessionId: string,
    id: string,
    status: 'proposed' | 'approved' | 'skipped' | 'applied'
  ) =>
    jsonFetch<DevBriefSession>(
      `/api/sessions/${encodeURIComponent(sessionId)}/doc-updates/status`,
      {
        method: 'POST',
        body: JSON.stringify({ id, status }),
      }
    ),

  completeSession: (sessionId: string) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/complete`, {
      method: 'POST',
    }),

  reopenSession: (sessionId: string) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/reopen`, {
      method: 'POST',
    }),

  saveHumanNotes: (sessionId: string, notes: string) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/notes`, {
      method: 'PATCH',
      body: JSON.stringify({ notes }),
    }),

  getDiffCoverage: (sessionId: string) =>
    jsonFetch<DiffCoverageReport>(`/api/sessions/${encodeURIComponent(sessionId)}/diff-coverage`),

  getGitFileDiff: (sessionId: string, relPath: string) =>
    jsonFetch<{ filePath: string; diff: string; isUntracked?: boolean }>(
      `/api/sessions/${encodeURIComponent(sessionId)}/git-file-diff?path=${encodeURIComponent(relPath)}`
    ),

  listServices: () => jsonFetch<{ services: ServiceCard[] }>('/api/knowledge/services'),

  upsertService: (
    payload: Omit<ServiceCard, 'id' | 'updatedAt' | 'recentSessionIds'> & {
      id?: string;
      linkSessionId?: string;
    }
  ) =>
    jsonFetch<{ service: ServiceCard; services: ServiceCard[] }>('/api/knowledge/services', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteService: (id: string) =>
    jsonFetch<{ ok: boolean; services: ServiceCard[] }>(
      `/api/knowledge/services/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ),

  listWorkspaceGlossary: () =>
    jsonFetch<{ glossary: WorkspaceGlossaryEntry[] }>('/api/knowledge/glossary'),

  toggleGlossaryKnown: (payload: {
    term: string;
    known: boolean;
    shortDef?: string;
    beginnerExplanation?: string;
    analogy?: string;
    whereUsed?: string;
  }) =>
    jsonFetch<{ glossary: WorkspaceGlossaryEntry[] }>('/api/knowledge/glossary/toggle-known', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteWorkspaceGlossary: (term: string) =>
    jsonFetch<{ ok: boolean; glossary: WorkspaceGlossaryEntry[] }>(
      `/api/knowledge/glossary/${encodeURIComponent(term)}`,
      { method: 'DELETE' }
    ),

  checkLocalHealth: (targets: { id: string; name: string; url: string }[]) =>
    jsonFetch<{ results: HealthCheckResult[] }>('/api/health-check', {
      method: 'POST',
      body: JSON.stringify({ targets }),
    }),
};

export function exportHtmlUrl(sessionId: string): string {
  return `/api/sessions/${encodeURIComponent(sessionId)}/export/html`;
}

export function assetUrl(sessionId: string, filename: string): string {
  return `/api/sessions/${encodeURIComponent(sessionId)}/assets/${encodeURIComponent(filename)}`;
}

export function buildCursorUri(ref: CodeRef, workspacePath?: string): string {
  let fullPath = ref.path.replace(/\\/g, '/');
  const isAbs = /^[a-zA-Z]:\//.test(fullPath) || fullPath.startsWith('/');
  if (!isAbs && workspacePath) {
    const base = workspacePath.replace(/\\/g, '/').replace(/\/+$/, '');
    fullPath = `${base}/${fullPath.replace(/^\/+/, '')}`;
  }
  const normalized = fullPath.startsWith('/') ? fullPath : `/${fullPath}`;
  const lineSuffix = ref.startLine ? `:${ref.startLine}` : '';
  return `cursor://file${encodeURI(normalized)}${lineSuffix}`;
}

export function resolveClientWorkItemUrl(
  session: DevBriefSession,
  config?: DevBriefConfig
): string | undefined {
  if (session.pbiUrl?.trim()) return session.pbiUrl.trim();
  const tpl = config?.workItemUrlTemplate?.trim();
  const rawId = session.pbiId?.trim();
  if (!tpl || !rawId) return undefined;
  const numMatch = rawId.match(/\d+/);
  const num = numMatch ? numMatch[0] : rawId;
  return tpl
    .replace(/\{id\}/gi, encodeURIComponent(rawId))
    .replace(/\{num\}/gi, encodeURIComponent(num));
}

export function detectTrackerLabel(url: string, customLabel?: string): string {
  if (customLabel?.trim()) return customLabel.trim();
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    const full = url.toLowerCase();
    if (host.includes('dev.azure.com') || host.includes('visualstudio.com') || full.includes('_workitems')) {
      return host.includes('dev.azure.com') ? 'Azure DevOps' : `DevOps (${parsed.hostname})`;
    }
    if (host.includes('jira') || parsed.pathname.toLowerCase().includes('/browse/')) {
      return 'Jira';
    }
    if (host.includes('github.com')) return 'GitHub';
    if (host.includes('gitlab')) return 'GitLab';
    if (host.includes('linear.app')) return 'Linear';
    return parsed.hostname;
  } catch {
    return 'Work Item';
  }
}

export function buildMarkdownReport(session: DevBriefSession, config?: DevBriefConfig): string {
  const lines: string[] = [];
  lines.push(`# ${session.pbiId ? `${session.pbiId}: ` : ''}${session.title}`);
  const workItemUrl = resolveClientWorkItemUrl(session, config);
  if (workItemUrl) lines.push(`Work Item: ${workItemUrl}`);
  lines.push(`Status: \`${session.phase}\``);
  lines.push('');

  if (session.overview) {
    lines.push('## Summary');
    lines.push(session.overview.tldr);
    lines.push('');
    lines.push(`**Business Goal:** ${session.overview.businessGoal}`);
    if (session.overview.affectedServices.length > 0) {
      lines.push(`**Affected Services:** ${session.overview.affectedServices.join(', ')}`);
    }
    lines.push('');
  }

  const approvedInvariants = session.blastRadius.filter((b) => b.humanApproved);
  if (approvedInvariants.length > 0) {
    lines.push('## Verified Invariants & Blast Radius');
    for (const b of approvedInvariants) {
      lines.push(`- **[${b.riskLevel.toUpperCase()}] ${b.service} — ${b.area}:** ${b.invariant}`);
    }
    lines.push('');
  }

  const keyReview = session.reviewCards.filter((c) => c.category !== 'boilerplate');
  if (keyReview.length > 0) {
    lines.push('## Key Behavioral Changes');
    for (const c of keyReview) {
      const icon = c.humanVerdict === 'approved' ? '✅' : c.humanVerdict === 'request_change' ? '🔧' : '⏳';
      lines.push(`- ${icon} **${c.title}** (\`${c.risk}\` / \`${c.category}\`): ${c.afterBehavior}`);
    }
    lines.push('');
  }

  if (session.verificationScenarios.length > 0) {
    lines.push('## Verification & Regression Evidence');
    for (const v of session.verificationScenarios) {
      const icon = v.status === 'passed' ? '✅' : v.status === 'failed' ? '❌' : '⏳';
      lines.push(`- ${icon} **[${v.kind}] ${v.title}** — ${v.actualOutcome || v.expectedOutcome} (${v.evidence.length} evidence item(s))`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
