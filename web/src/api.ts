import type {
  CodeRef,
  DevBriefSession,
  FeedbackKind,
  FeedbackTargetType,
  SessionSummary,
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

export const api = {
  listSessions: () => jsonFetch<{ dataDir: string; sessions: SessionSummary[] }>('/api/sessions'),

  getSession: (id: string) => jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(id)}`),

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

  answerOpenQuestion: (sessionId: string, id: string, answer: string) =>
    jsonFetch<DevBriefSession>(
      `/api/sessions/${encodeURIComponent(sessionId)}/open-questions/answer`,
      {
        method: 'POST',
        body: JSON.stringify({ id, answer }),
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

  resolveFeedback: (sessionId: string, feedbackId: string) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/feedback/resolve`, {
      method: 'POST',
      body: JSON.stringify({ feedbackId }),
    }),

  approveSpec: (sessionId: string) =>
    jsonFetch<DevBriefSession>(`/api/sessions/${encodeURIComponent(sessionId)}/approve-spec`, {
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
};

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
