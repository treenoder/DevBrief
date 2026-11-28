import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Cpu,
  Eye,
  GitPullRequest,
  HelpCircle,
  Info,
  MessageSquarePlus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { DevBriefSession, DiffCoverageReport, ReviewCard } from '../types';
import type { Lang, Translations } from '../i18n';
import { api, buildCursorUri } from '../api';
import { Tooltip } from './Tooltip';

interface ReviewTabProps {
  session: DevBriefSession;
  lang: Lang;
  t: Translations;
  showTips: boolean;
  onToggleTips: () => void;
  onUpdate: (session: DevBriefSession) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
}

const RISK_ORDER: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const RISK_BADGE: Record<string, string> = {
  critical: 'badge-red',
  high: 'badge-amber',
  medium: 'badge-accent',
  low: 'badge-neutral',
};

function renderDiffLines(snippet: string) {
  return snippet.split(/\r?\n/).map((line, i) => {
    let cls = 'diff-line';
    if (line.startsWith('+') && !line.startsWith('+++')) cls += ' diff-line-add';
    else if (line.startsWith('-') && !line.startsWith('---')) cls += ' diff-line-del';
    else if (line.startsWith('@@')) cls += ' diff-line-hunk';
    return (
      <div key={i} className={cls}>
        {line}
      </div>
    );
  });
}

export const ReviewTab: React.FC<ReviewTabProps> = ({
  session,
  lang,
  t,
  showTips,
  onToggleTips,
  onUpdate,
  onNotify,
}) => {
  const [filter, setFilter] = useState<'focus' | 'all' | 'stack' | 'boilerplate'>('focus');
  const [expandedDiffs, setExpandedDiffs] = useState<Record<string, boolean>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [copiedDiffKey, setCopiedDiffKey] = useState<string | null>(null);
  const [coverage, setCoverage] = useState<DiffCoverageReport | null>(null);
  const [loadingCov, setLoadingCov] = useState(false);
  const [showAllCovFiles, setShowAllCovFiles] = useState(false);
  const [realDiffs, setRealDiffs] = useState<Record<string, string>>({});
  const [loadingDiffPath, setLoadingDiffPath] = useState<string | null>(null);

  const isRu = lang === 'ru';

  const loadCoverage = useCallback(async () => {
    setLoadingCov(true);
    try {
      const report = await api.getDiffCoverage(session.id);
      setCoverage(report);
    } catch {
      setCoverage(null);
    } finally {
      setLoadingCov(false);
    }
  }, [session.id]);

  useEffect(() => {
    loadCoverage();
  }, [loadCoverage, session.reviewCards.length]);

  const handleViewRealDiff = async (filePath: string) => {
    if (realDiffs[filePath]) {
      setRealDiffs((prev) => {
        const next = { ...prev };
        delete next[filePath];
        return next;
      });
      return;
    }
    setLoadingDiffPath(filePath);
    try {
      const res = await api.getGitFileDiff(session.id, filePath);
      setRealDiffs((prev) => ({ ...prev, [filePath]: res.diff }));
    } catch (err) {
      setRealDiffs((prev) => ({
        ...prev,
        [filePath]: `Error loading git diff: ${err instanceof Error ? err.message : String(err)}`,
      }));
    } finally {
      setLoadingDiffPath(null);
    }
  };

  const handleAskAboutUncovered = async (filePath: string) => {
    const updated = await api.submitFeedback(session.id, {
      targetType: 'review',
      targetId: filePath,
      targetLabel: `Uncovered file: ${filePath}`,
      kind: 'question',
      message: isRu
        ? `Файл "${filePath}" изменён в git, но не попал в карточки ревью. Объясни, что там изменилось и зачем, и добавь карточку если это важно.`
        : `File "${filePath}" is modified in git but not covered by any review card. Explain what changed and why, and add a review card if significant.`,
    });
    onUpdate(updated);
    onNotify(t.toastQuestionQueued, 'warning');
  };

  const sortedCards = [...session.reviewCards].sort(
    (a, b) => (RISK_ORDER[a.risk] ?? 9) - (RISK_ORDER[b.risk] ?? 9)
  );

  const visibleCards = sortedCards.filter((c) => {
    if (filter === 'focus') return c.category !== 'boilerplate';
    if (filter === 'stack') return Boolean(c.stackBridgeNote) || c.category === 'new_stack_bridge';
    if (filter === 'boilerplate') return c.category === 'boilerplate';
    return true;
  });

  // Clicking an already-active verdict toggles it back to pending (reversible!)
  const handleToggleVerdict = async (
    card: ReviewCard,
    verdict: 'approved' | 'ask_why' | 'request_change'
  ) => {
    const nextVerdict = card.humanVerdict === verdict ? 'pending' : verdict;
    const comment = nextVerdict === 'pending' ? '' : (comments[card.id] ?? card.humanComment ?? '');
    onUpdate(await api.setReviewVerdict(session.id, card.id, nextVerdict, comment));
    onNotify(nextVerdict === 'pending' ? t.toastVerdictReset : t.toastVerdictSaved, 'info');
  };

  const handleResetVerdict = async (card: ReviewCard) => {
    onUpdate(await api.setReviewVerdict(session.id, card.id, 'pending', ''));
    setComments((prev) => ({ ...prev, [card.id]: '' }));
    onNotify(t.toastVerdictReset, 'info');
  };

  const handleApproveBoilerplate = async () => {
    onUpdate(await api.approveBoilerplate(session.id));
    onNotify(t.toastBoilerplateApproved, 'success');
  };

  const handleExpandAll = (open: boolean) => {
    const next: Record<string, boolean> = {};
    for (const c of session.reviewCards) next[c.id] = open;
    setExpandedDiffs(next);
  };

  const handleApproveAll = async () => {
    onUpdate(await api.approveReview(session.id));
  };

  const handleCopyDiff = async (key: string, snippet: string) => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedDiffKey(key);
      setTimeout(() => setCopiedDiffKey(null), 1600);
    } catch {
      // ignore
    }
  };

  if (session.reviewCards.length === 0) {
    return (
      <div className="empty-state card">
        <GitPullRequest size={28} color="var(--accent)" />
        <h3>{t.reviewEmptyTitle}</h3>
        <p>{t.reviewEmptyDesc}</p>
      </div>
    );
  }

  const boilerplateCount = session.reviewCards.filter((c) => c.category === 'boilerplate').length;
  const pendingBoilerplateCount = session.reviewCards.filter(
    (c) => c.category === 'boilerplate' && c.humanVerdict === 'pending'
  ).length;
  const approvedCount = session.reviewCards.filter((c) => c.humanVerdict === 'approved').length;

  return (
    <div className="content-container">
      {showTips && (
        <div className="tip-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Info size={16} color="var(--accent)" style={{ flexShrink: 0 }} />
            <span>{t.reviewTipBanner}</span>
          </div>
          <button className="btn btn-sm" onClick={onToggleTips}>
            {t.hideTips}
          </button>
        </div>
      )}

      {/* Diff Coverage Auditor (Anti-Hallucination Guard against omitted git edits!) */}
      {coverage && coverage.available && coverage.totalChangedFiles > 0 && (
        <section
          className="card"
          style={{
            padding: '14px 18px',
            borderColor: coverage.uncoveredCount > 0 ? 'var(--amber)' : 'var(--green)',
          }}
        >
          <div className="card-header" style={{ marginBottom: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {coverage.uncoveredCount > 0 ? (
                <AlertTriangle size={16} color="var(--amber)" />
              ) : (
                <ShieldCheck size={16} color="var(--green)" />
              )}
              <strong style={{ fontSize: 14 }}>
                {isRu ? 'Аудит покрытия реального git diff:' : 'Real Git Diff Coverage Auditor:'}
              </strong>
              <span
                className={`badge ${coverage.uncoveredCount > 0 ? 'badge-amber' : 'badge-green'}`}
              >
                {coverage.coveredCount}/{coverage.totalChangedFiles}{' '}
                {isRu ? 'файлов в карточках' : 'files covered'} ({coverage.coveragePct}%)
              </span>
              {coverage.uncoveredCount > 0 && (
                <span className="badge badge-red">
                  {isRu
                    ? `Не упомянуто агентом: ${coverage.uncoveredCount}`
                    : `Not mentioned by agent: ${coverage.uncoveredCount}`}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className="btn btn-sm"
                onClick={() => setShowAllCovFiles((v) => !v)}
              >
                {showAllCovFiles
                  ? isRu
                    ? 'Скрыть список'
                    : 'Hide files'
                  : isRu
                    ? `Показать файлы (${coverage.totalChangedFiles})`
                    : `Inspect files (${coverage.totalChangedFiles})`}
              </button>
              <button className="btn btn-sm" disabled={loadingCov} onClick={loadCoverage}>
                <RefreshCw size={12} />
              </button>
            </div>
          </div>

          <div className="progress-track">
            <div
              className="progress-fill"
              style={{
                width: `${coverage.coveragePct}%`,
                background: coverage.uncoveredCount > 0 ? 'var(--amber)' : 'var(--green)',
              }}
            />
          </div>

          {(coverage.uncoveredCount > 0 || showAllCovFiles) && (
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(showAllCovFiles
                ? coverage.files
                : coverage.files.filter((f) => !f.covered)
              ).map((f) => (
                <div
                  key={f.path}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-elevated)',
                    border: `1px solid ${f.covered ? 'var(--border)' : 'var(--amber)'}`,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`badge ${f.covered ? 'badge-green' : 'badge-amber'}`}>
                        {f.covered ? (isRu ? 'Покрыт' : 'Covered') : isRu ? 'Пропущен' : 'Uncovered'}
                      </span>
                      <code style={{ fontSize: 12 }}>{f.path}</code>
                      {(f.additions > 0 || f.deletions > 0) && (
                        <span style={{ fontSize: 11.5, fontFamily: 'var(--font-mono)' }}>
                          <span style={{ color: 'var(--green)' }}>+{f.additions}</span>{' '}
                          <span style={{ color: 'var(--red)' }}>-{f.deletions}</span>
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        className="btn btn-sm"
                        disabled={loadingDiffPath === f.path}
                        onClick={() => handleViewRealDiff(f.path)}
                      >
                        <Eye size={12} />
                        {realDiffs[f.path]
                          ? isRu
                            ? 'Скрыть diff'
                            : 'Hide diff'
                          : isRu
                            ? 'Реальный diff'
                            : 'Real git diff'}
                      </button>
                      <a
                        className="btn btn-sm"
                        href={buildCursorUri({ path: f.path }, session.workspacePath)}
                      >
                        Cursor →
                      </a>
                      {!f.covered && (
                        <button
                          className="btn btn-sm btn-warning"
                          onClick={() => handleAskAboutUncovered(f.path)}
                        >
                          <MessageSquarePlus size={12} />
                          {isRu ? 'Спросить агента' : 'Ask agent'}
                        </button>
                      )}
                    </div>
                  </div>
                  {realDiffs[f.path] && (
                    <div className="diff-block" style={{ marginTop: 8 }}>
                      <pre className="diff-pre">{renderDiffLines(realDiffs[f.path])}</pre>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Filter & Summary Bar */}
      <div className="card" style={{ padding: '14px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              className={`btn btn-sm ${filter === 'focus' ? 'btn-primary' : ''}`}
              onClick={() => setFilter('focus')}
            >
              {t.filterFocus(session.reviewCards.length - boilerplateCount)}
            </button>
            <button
              className={`btn btn-sm ${filter === 'stack' ? 'btn-primary' : ''}`}
              onClick={() => setFilter('stack')}
            >
              <Cpu size={12} /> {t.filterStackBridge}
            </button>
            <button
              className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : ''}`}
              onClick={() => setFilter('all')}
            >
              {t.filterAll(session.reviewCards.length)}
            </button>
            {boilerplateCount > 0 && (
              <button
                className={`btn btn-sm ${filter === 'boilerplate' ? 'btn-primary' : ''}`}
                onClick={() => setFilter('boilerplate')}
              >
                {t.filterBoilerplate(boilerplateCount)}
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <button className="btn btn-sm" onClick={() => handleExpandAll(true)}>
              {t.expandAllDiffs}
            </button>
            <button className="btn btn-sm" onClick={() => handleExpandAll(false)}>
              {t.collapseAllDiffs}
            </button>
            {pendingBoilerplateCount > 0 && (
              <Tooltip
                title={t.tips.approveBoilerplate.title}
                description={t.tips.approveBoilerplate.desc}
              >
                <button className="btn btn-sm" onClick={handleApproveBoilerplate}>
                  <CheckCircle2 size={12} /> {t.approveBoilerplateBtn(pendingBoilerplateCount)}
                </button>
              </Tooltip>
            )}
            <span className="badge badge-green">
              {t.approvedProgress(approvedCount, session.reviewCards.length)}
            </span>
            <Tooltip
              title={t.tips.goToVerification.title}
              description={t.tips.goToVerification.desc}
            >
              <button className="btn btn-sm btn-primary" onClick={handleApproveAll}>
                <CheckCircle2 size={13} /> {t.goToVerification}
              </button>
            </Tooltip>
          </div>
        </div>
      </div>

      {/* Review Cards */}
      {visibleCards.map((card) => {
        const isDiffOpen =
          expandedDiffs[card.id] !== undefined
            ? expandedDiffs[card.id]
            : card.risk === 'critical' || card.risk === 'high';
        const borderColor =
          card.humanVerdict === 'approved'
            ? 'var(--green)'
            : card.humanVerdict === 'request_change'
              ? 'var(--red)'
              : card.humanVerdict === 'ask_why'
                ? 'var(--amber)'
                : 'var(--border)';

        return (
          <article key={card.id} className="card" style={{ borderColor }}>
            <div className="card-header" style={{ alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span className={`badge ${RISK_BADGE[card.risk]}`}>{card.risk.toUpperCase()}</span>
                  <span className="badge badge-accent">{t.categories[card.category]}</span>
                  {card.service && <span className="badge badge-neutral">{card.service}</span>}
                  {card.stack && <span className="badge badge-purple">{card.stack}</span>}
                </div>
                <h3 style={{ margin: 0, fontSize: 16 }}>{card.title}</h3>
              </div>

              <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
                <Tooltip title={t.tips.verdictOk.title} description={t.tips.verdictOk.desc}>
                  <button
                    className={`btn btn-sm ${card.humanVerdict === 'approved' ? 'btn-success' : ''}`}
                    onClick={() => handleToggleVerdict(card, 'approved')}
                  >
                    <CheckCircle2 size={13} /> {t.verdictOk}
                  </button>
                </Tooltip>

                <Tooltip title={t.tips.verdictAskWhy.title} description={t.tips.verdictAskWhy.desc}>
                  <button
                    className={`btn btn-sm ${card.humanVerdict === 'ask_why' ? 'btn-warning' : ''}`}
                    onClick={() => handleToggleVerdict(card, 'ask_why')}
                  >
                    <HelpCircle size={13} /> {t.verdictAskWhy}
                  </button>
                </Tooltip>

                <Tooltip title={t.tips.verdictFix.title} description={t.tips.verdictFix.desc}>
                  <button
                    className={`btn btn-sm ${card.humanVerdict === 'request_change' ? 'btn-danger' : ''}`}
                    onClick={() => handleToggleVerdict(card, 'request_change')}
                  >
                    <Wrench size={13} /> {t.verdictFix}
                  </button>
                </Tooltip>

                {card.humanVerdict !== 'pending' && (
                  <Tooltip
                    title={t.tips.resetVerdict.title}
                    description={t.tips.resetVerdict.desc}
                  >
                    <button
                      className="btn btn-sm"
                      onClick={() => handleResetVerdict(card)}
                      aria-label={t.reset}
                    >
                      <RotateCcw size={12} />
                    </button>
                  </Tooltip>
                )}
              </div>
            </div>

            <p style={{ margin: '0 0 10px' }}>{card.summary}</p>

            <div className="grid-2">
              {card.beforeBehavior && (
                <div className="callout" style={{ marginTop: 0, borderLeftColor: 'var(--text-dim)' }}>
                  <div style={{ fontSize: 11, fontWeight: 650, color: 'var(--text-muted)' }}>
                    {t.beforeLabel}
                  </div>
                  <div style={{ marginTop: 3, fontSize: 13 }}>{card.beforeBehavior}</div>
                </div>
              )}
              <div className="callout callout-green" style={{ marginTop: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 650, color: 'var(--green)' }}>
                  {t.afterLabel}
                </div>
                <div style={{ marginTop: 3, fontSize: 13 }}>{card.afterBehavior}</div>
              </div>
            </div>

            {card.whyAgentChoseThis && (
              <div className="callout callout-amber">
                <strong style={{ fontSize: 12 }}>{t.agentDecisionPoint}</strong>
                {card.whyAgentChoseThis}
              </div>
            )}

            {card.stackBridgeNote && (
              <div className="callout callout-purple">
                <strong style={{ fontSize: 12, color: 'var(--purple)' }}>
                  {t.stackBridgeLabel}
                </strong>
                {card.stackBridgeNote}
              </div>
            )}

            {/* Code Refs */}
            {card.codeRefs.length > 0 && (
              <div className="code-refs">
                {card.codeRefs.map((ref, idx) => (
                  <a
                    key={idx}
                    className="code-ref-link"
                    href={buildCursorUri(ref, session.workspacePath)}
                  >
                    <Code2 size={12} color="var(--accent)" />
                    {ref.path}
                    {ref.startLine ? `:${ref.startLine}` : ''}
                  </a>
                ))}
              </div>
            )}

            {/* Focused Diff Viewer */}
            {card.diffs.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <button
                  className="btn btn-sm"
                  onClick={() =>
                    setExpandedDiffs((prev) => ({ ...prev, [card.id]: !isDiffOpen }))
                  }
                >
                  {isDiffOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  {t.keyDiff(card.diffs.length)}
                </button>

                {isDiffOpen &&
                  card.diffs.map((d, idx) => {
                    const diffKey = `${card.id}-${idx}`;
                    return (
                      <div key={idx} className="diff-block">
                        <div className="diff-header">
                          <span>
                            {d.filePath}
                            {d.startLine ? `:${d.startLine}` : ''}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <button
                              className="btn btn-sm"
                              style={{ padding: '2px 7px', fontSize: 11 }}
                              onClick={() => handleCopyDiff(diffKey, d.snippet)}
                            >
                              {copiedDiffKey === diffKey ? <Check size={11} /> : <Copy size={11} />}
                              {copiedDiffKey === diffKey ? t.copied : t.copy}
                            </button>
                            <a
                              href={buildCursorUri(
                                { path: d.filePath, startLine: d.startLine },
                                session.workspacePath
                              )}
                              style={{ color: '#79c0ff', fontSize: 11.5 }}
                            >
                              {t.openInCursorArrow}
                            </a>
                          </div>
                        </div>
                        <pre className="diff-pre">{renderDiffLines(d.snippet)}</pre>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Comment / Resolution area */}
            <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
              <input
                className="input"
                placeholder={t.reviewCommentPlaceholder}
                value={comments[card.id] ?? card.humanComment ?? ''}
                onChange={(e) => setComments((prev) => ({ ...prev, [card.id]: e.target.value }))}
              />
              <button
                className="btn btn-sm"
                onClick={async () => {
                  const comment = comments[card.id] ?? card.humanComment ?? '';
                  const targetVerdict =
                    card.humanVerdict === 'pending' ? 'ask_why' : card.humanVerdict;
                  onUpdate(
                    await api.setReviewVerdict(session.id, card.id, targetVerdict, comment)
                  );
                  onNotify(t.toastVerdictSaved, 'info');
                }}
              >
                {t.saveComment}
              </button>
            </div>

            {card.agentResolution && (
              <div className="callout callout-green">
                <strong style={{ fontSize: 12 }}>{t.agentResolution}</strong>
                {card.agentResolution}
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
};
