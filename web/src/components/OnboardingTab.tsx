import React, { useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Edit3,
  HelpCircle,
  Info,
  Layers,
  MessageSquarePlus,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { DevBriefSession, GlossaryTerm, RiskLevel, WorkspaceGlossaryEntry } from '../types';
import type { Lang, Translations } from '../i18n';
import { api, buildCursorUri } from '../api';
import { MermaidView } from './MermaidView';
import { GlossaryText } from './GlossaryText';
import { Tooltip } from './Tooltip';

interface OnboardingTabProps {
  session: DevBriefSession;
  workspaceGlossary: WorkspaceGlossaryEntry[];
  theme: 'dark' | 'light';
  lang: Lang;
  t: Translations;
  showTips: boolean;
  onToggleTips: () => void;
  onUpdate: (session: DevBriefSession) => void;
  onWorkspaceGlossaryChange: (glossary: WorkspaceGlossaryEntry[]) => void;
  onNotify: (
    msg: string,
    tone?: 'info' | 'success' | 'warning',
    undo?: { label?: string; action: () => Promise<void> | void }
  ) => void;
}

const RISK_BADGE: Record<string, string> = {
  critical: 'badge-red',
  high: 'badge-amber',
  medium: 'badge-accent',
  low: 'badge-neutral',
};

export const OnboardingTab: React.FC<OnboardingTabProps> = ({
  session,
  workspaceGlossary,
  theme,
  lang,
  t,
  showTips,
  onToggleTips,
  onUpdate,
  onWorkspaceGlossaryChange,
  onNotify,
}) => {
  const [diagramMode, setDiagramMode] = useState<'both' | 'asis' | 'tobe'>('both');
  const [showAllServices, setShowAllServices] = useState(false);
  const [expandedTech, setExpandedTech] = useState<Record<string, boolean>>({});
  const [selectedGlossary, setSelectedGlossary] = useState<GlossaryTerm | null>(null);
  const [askStepId, setAskStepId] = useState<string | null>(null);
  const [askText, setAskText] = useState('');
  const [editingFbId, setEditingFbId] = useState<string | null>(null);
  const [editingFbText, setEditingFbText] = useState('');
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});
  const [glossarySearch, setGlossarySearch] = useState('');
  const [showAddInvariant, setShowAddInvariant] = useState(false);
  const [invService, setInvService] = useState('');
  const [invArea, setInvArea] = useState('');
  const [invRule, setInvRule] = useState('');
  const [invBreak, setInvBreak] = useState('');
  const [invRisk, setInvRisk] = useState<RiskLevel>('high');
  const [busy, setBusy] = useState(false);

  const understoodCount = session.walkthrough.filter((w) => w.humanUnderstood).length;
  const progressPct = session.walkthrough.length
    ? Math.round((understoodCount / session.walkthrough.length) * 100)
    : 0;

  const handleToggleStep = async (stepId: string, understood: boolean) => {
    setBusy(true);
    try {
      onUpdate(await api.toggleWalkthrough(session.id, stepId, understood));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitStepQuestion = async (stepId: string, stepTitle: string) => {
    if (!askText.trim()) return;
    setBusy(true);
    try {
      const updated = await api.submitFeedback(session.id, {
        targetType: 'walkthrough',
        targetId: stepId,
        targetLabel: stepTitle,
        kind: 'explain_simpler',
        message: askText.trim(),
      });
      const created = updated.feedback[updated.feedback.length - 1];
      onUpdate(updated);
      setAskText('');
      setAskStepId(null);
      onNotify(t.toastQuestionQueued, 'warning', {
        label: t.undo,
        action: async () => {
          if (!created) return;
          onUpdate(await api.deleteFeedback(session.id, created.id));
          onNotify(t.toastQuestionCancelled, 'info');
        },
      });
    } finally {
      setBusy(false);
    }
  };

  const knownTermSet = new Set(
    workspaceGlossary.filter((g) => g.knownByHuman).map((g) => g.term.toLowerCase())
  );

  const handleToggleKnownTerm = async (term: GlossaryTerm) => {
    const currentlyKnown = knownTermSet.has(term.term.toLowerCase());
    const res = await api.toggleGlossaryKnown({
      term: term.term,
      known: !currentlyKnown,
      shortDef: term.shortDef,
      beginnerExplanation: term.beginnerExplanation,
      analogy: term.analogy,
      whereUsed: term.whereUsed,
    });
    onWorkspaceGlossaryChange(res.glossary);
    onNotify(
      !currentlyKnown
        ? lang === 'ru'
          ? `Термин «${term.term}» отмечен как известный — агент не будет повторяться.`
          : `"${term.term}" marked known — Cursor will skip re-explaining it.`
        : lang === 'ru'
          ? `Термин «${term.term}» снова в списке изучения.`
          : `"${term.term}" unmarked as known.`,
      'info'
    );
  };

  const handleAskGlossary = async (term: GlossaryTerm) => {
    setBusy(true);
    try {
      const updated = await api.submitFeedback(session.id, {
        targetType: 'glossary',
        targetId: term.term,
        targetLabel: `${t.termLabel}: ${term.term}`,
        kind: 'explain_simpler',
        message: t.explainTermPrompt(term.term),
      });
      const created = updated.feedback[updated.feedback.length - 1];
      onUpdate(updated);
      onNotify(t.toastQuestionQueued, 'warning', {
        label: t.undo,
        action: async () => {
          if (!created) return;
          onUpdate(await api.deleteFeedback(session.id, created.id));
          onNotify(t.toastQuestionCancelled, 'info');
        },
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCancelFeedback = async (feedbackId: string) => {
    onUpdate(await api.deleteFeedback(session.id, feedbackId));
    onNotify(t.toastQuestionCancelled, 'info');
  };

  const handleSaveFeedbackEdit = async (feedbackId: string) => {
    if (!editingFbText.trim()) return;
    onUpdate(await api.updateFeedback(session.id, feedbackId, { message: editingFbText.trim() }));
    setEditingFbId(null);
    setEditingFbText('');
    onNotify(t.toastQuestionUpdated, 'success');
  };

  const handleToggleInvariant = async (id: string, approved: boolean) => {
    onUpdate(await api.updateBlastRadius(session.id, { id, humanApproved: approved }));
  };

  const handleAddInvariant = async () => {
    if (!invRule.trim()) return;
    setBusy(true);
    try {
      const updated = await api.addBlastRadius(session.id, {
        service: invService.trim() || 'custom',
        area: invArea.trim() || 'Edge case / constraint',
        riskLevel: invRisk,
        invariant: invRule.trim(),
        whatCouldBreak: invBreak.trim() || undefined,
      });
      onUpdate(updated);
      setInvService('');
      setInvArea('');
      setInvRule('');
      setInvBreak('');
      setShowAddInvariant(false);
      onNotify(t.toastInvariantAdded, 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleAnswerQuestion = async (id: string, answer: string) => {
    if (!answer.trim()) return;
    onUpdate(await api.answerOpenQuestion(session.id, id, answer.trim()));
  };

  const handleClearAnswer = async (id: string) => {
    onUpdate(await api.clearOpenQuestion(session.id, id));
    setCustomAnswers((prev) => ({ ...prev, [id]: '' }));
  };

  const handleApproveSpec = async () => {
    const updated = await api.approveSpec(session.id);
    onUpdate(updated);
    onNotify(t.toastSpecApproved, 'success', {
      label: t.undo,
      action: async () => {
        onUpdate(await api.unapproveSpec(session.id));
        onNotify(t.toastSpecReverted, 'info');
      },
    });
  };

  const handleUnapproveSpec = async () => {
    onUpdate(await api.unapproveSpec(session.id));
    onNotify(t.toastSpecReverted, 'info');
  };

  const filteredGlossary = session.glossary.filter((g) => {
    const q = glossarySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      g.term.toLowerCase().includes(q) ||
      g.shortDef.toLowerCase().includes(q) ||
      g.beginnerExplanation.toLowerCase().includes(q)
    );
  });

  if (
    !session.overview &&
    session.walkthrough.length === 0 &&
    session.blastRadius.length === 0
  ) {
    return (
      <div className="empty-state card">
        <Sparkles size={28} color="var(--accent)" />
        <h3>{t.onboardingEmptyTitle}</h3>
        <p>{t.onboardingEmptyDesc}</p>
      </div>
    );
  }

  const services = session.overview?.affectedServices || [];
  const MAX_VISIBLE_SERVICES = 8;
  const visibleServices = showAllServices ? services : services.slice(0, MAX_VISIBLE_SERVICES);

  return (
    <div className="content-container">
      {/* Contextual Guidance Tip Banner */}
      {showTips && (
        <div className="tip-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Info size={16} color="var(--accent)" style={{ flexShrink: 0 }} />
            <span>{t.onboardingTipBanner}</span>
          </div>
          <button className="btn btn-sm" onClick={onToggleTips}>
            {t.hideTips}
          </button>
        </div>
      )}

      {/* 1. Executive Overview — Fixed Full-Width Layout even with many service tags! */}
      {session.overview && (
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Layers size={17} color="var(--accent)" />
              {t.oneScreenMap}
            </h2>
            {!showTips && (
              <button className="btn btn-sm" onClick={onToggleTips}>
                <Info size={12} /> {t.showTips}
              </button>
            )}
          </div>

          {services.length > 0 && (
            <div className="services-strip">
              <span className="services-strip-label">
                {t.affectedServicesLabel(services.length)}
              </span>
              <div className="services-chip-list">
                {visibleServices.map((svc) => (
                  <span key={svc} className="badge badge-purple">
                    {svc}
                  </span>
                ))}
                {services.length > MAX_VISIBLE_SERVICES && (
                  <button
                    className="btn btn-sm"
                    onClick={() => setShowAllServices((v) => !v)}
                  >
                    {showAllServices
                      ? t.showLess
                      : t.showMore(services.length - MAX_VISIBLE_SERVICES)}
                  </button>
                )}
              </div>
            </div>
          )}

          <p style={{ margin: '0 0 10px', fontSize: 14.5 }}>
            <GlossaryText
              text={session.overview.tldr}
              glossary={session.glossary}
              onSelectTerm={setSelectedGlossary}
            />
          </p>

          <div className="grid-2" style={{ marginTop: 12 }}>
            <div className="callout" style={{ marginTop: 0 }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                {t.businessGoal}
              </div>
              <div style={{ marginTop: 4 }}>{session.overview.businessGoal}</div>
            </div>
            {session.overview.whyNow && (
              <div className="callout callout-amber" style={{ marginTop: 0 }}>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                  {t.whyNow}
                </div>
                <div style={{ marginTop: 4 }}>{session.overview.whyNow}</div>
              </div>
            )}
          </div>

          {session.overview.relevantDocs.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                {t.relevantDocs}
              </div>
              <div className="code-refs">
                {session.overview.relevantDocs.map((doc, idx) => (
                  <a
                    key={idx}
                    className="code-ref-link"
                    href={buildCursorUri(doc, session.workspacePath)}
                    title={doc.note || t.openInCursor}
                  >
                    <BookMarked size={12} color="var(--accent)" />
                    {doc.path}
                    {doc.startLine ? `:${doc.startLine}` : ''}
                    {doc.note ? ` — ${doc.note}` : ''}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* AS-IS / TO-BE Mermaid Diagrams with Fullscreen Zoom */}
          {(session.overview.asIsMermaid || session.overview.toBeMermaid) && (
            <div style={{ marginTop: 18 }}>
              <div className="card-header" style={{ marginBottom: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)' }}>
                  {t.dataFlowTitle}
                </span>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    className={`btn btn-sm ${diagramMode === 'both' ? 'btn-primary' : ''}`}
                    onClick={() => setDiagramMode('both')}
                  >
                    {t.sideBySide}
                  </button>
                  {session.overview.asIsMermaid && (
                    <button
                      className={`btn btn-sm ${diagramMode === 'asis' ? 'btn-primary' : ''}`}
                      onClick={() => setDiagramMode('asis')}
                    >
                      {t.asIsBtn}
                    </button>
                  )}
                  {session.overview.toBeMermaid && (
                    <button
                      className={`btn btn-sm ${diagramMode === 'tobe' ? 'btn-primary' : ''}`}
                      onClick={() => setDiagramMode('tobe')}
                    >
                      {t.toBeBtn}
                    </button>
                  )}
                </div>
              </div>

              <div className={diagramMode === 'both' ? 'grid-2' : ''}>
                {session.overview.asIsMermaid && diagramMode !== 'tobe' && (
                  <div>
                    <div className="badge badge-neutral" style={{ marginBottom: 6 }}>
                      {t.asIsBadge}
                    </div>
                    <MermaidView
                      code={session.overview.asIsMermaid}
                      theme={theme}
                      title={t.asIsBadge}
                      t={t}
                    />
                  </div>
                )}
                {session.overview.toBeMermaid && diagramMode !== 'asis' && (
                  <div>
                    <div className="badge badge-green" style={{ marginBottom: 6 }}>
                      {t.toBeBadge}
                    </div>
                    <MermaidView
                      code={session.overview.toBeMermaid}
                      theme={theme}
                      title={t.toBeBadge}
                      t={t}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Selected Glossary Popover Banner */}
      {selectedGlossary && (
        <div className="glossary-popover">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ color: 'var(--cyan)', fontSize: 15 }}>
              {t.termLabel}: {selectedGlossary.term}
            </strong>
            <div style={{ display: 'flex', gap: 6 }}>
              <Tooltip
                title={t.tips.glossarySimpler.title}
                description={t.tips.glossarySimpler.desc}
              >
                <button
                  className="btn btn-sm"
                  disabled={busy}
                  onClick={() => handleAskGlossary(selectedGlossary)}
                >
                  <HelpCircle size={12} /> {t.explainEvenSimpler}
                </button>
              </Tooltip>
              <button className="btn btn-sm" onClick={() => setSelectedGlossary(null)}>
                {t.close}
              </button>
            </div>
          </div>
          <p style={{ margin: '6px 0' }}>{selectedGlossary.beginnerExplanation}</p>
          {selectedGlossary.analogy && (
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              <strong>{t.analogyLabel}</strong> {selectedGlossary.analogy}
            </div>
          )}
          {selectedGlossary.whereUsed && (
            <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 4 }}>
              {t.whereUsedLabel} {selectedGlossary.whereUsed}
            </div>
          )}
        </div>
      )}

      {/* 2. Incremental Walkthrough */}
      {session.walkthrough.length > 0 && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Sparkles size={17} color="var(--green)" />
                {t.walkthroughTitle}
              </h2>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
                {t.walkthroughSubtitle}
              </div>
            </div>
            <span className="badge badge-green">
              {t.understoodProgress(understoodCount, session.walkthrough.length, progressPct)}
            </span>
          </div>

          <div className="progress-track" style={{ marginBottom: 16 }}>
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {session.walkthrough.map((step) => {
              const stepFeedback = session.feedback.filter(
                (f) => f.targetType === 'walkthrough' && f.targetId === step.id
              );
              const isTechOpen = Boolean(expandedTech[step.id]);
              const isAsking = askStepId === step.id;

              return (
                <div
                  key={step.id}
                  style={{
                    border: `1px solid ${step.humanUnderstood ? 'var(--green)' : 'var(--border)'}`,
                    borderRadius: 'var(--radius-sm)',
                    padding: '14px 16px',
                    background: 'var(--bg-elevated)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="badge badge-accent">{t.stepPrefix(step.order)}</span>
                      {step.service && <span className="badge badge-neutral">{step.service}</span>}
                      <strong style={{ fontSize: 15 }}>{step.title}</strong>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <Tooltip
                        title={t.tips.markUnderstood.title}
                        description={t.tips.markUnderstood.desc}
                      >
                        <button
                          className={`btn btn-sm ${step.humanUnderstood ? 'btn-success' : ''}`}
                          disabled={busy}
                          onClick={() => handleToggleStep(step.id, !step.humanUnderstood)}
                        >
                          <CheckCircle2 size={13} />
                          {step.humanUnderstood ? t.understood : t.markUnderstood}
                        </button>
                      </Tooltip>

                      <Tooltip
                        title={t.tips.explainSimpler.title}
                        description={t.tips.explainSimpler.desc}
                      >
                        <button
                          className="btn btn-sm"
                          onClick={() => {
                            setAskStepId(isAsking ? null : step.id);
                            setAskText('');
                          }}
                        >
                          <MessageSquarePlus size={13} />
                          {t.explainSimpler}
                        </button>
                      </Tooltip>
                    </div>
                  </div>

                  {/* Beginner explanation */}
                  <p style={{ margin: '10px 0 8px', fontSize: 14 }}>
                    <GlossaryText
                      text={step.simpleExplanation}
                      glossary={session.glossary}
                      onSelectTerm={setSelectedGlossary}
                    />
                  </p>

                  {step.whyItMatters && (
                    <div className="callout" style={{ marginTop: 8 }}>
                      <strong style={{ fontSize: 12, color: 'var(--accent)' }}>
                        {t.causeEffect}
                      </strong>
                      <GlossaryText
                        text={step.whyItMatters}
                        glossary={session.glossary}
                        onSelectTerm={setSelectedGlossary}
                      />
                    </div>
                  )}

                  {/* Collapsible technical details & Cursor deep links */}
                  {(step.technicalDetails || step.codeRefs.length > 0) && (
                    <div style={{ marginTop: 10 }}>
                      <button
                        className="btn btn-sm"
                        onClick={() =>
                          setExpandedTech((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                        }
                      >
                        {isTechOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                        <Code2 size={13} />
                        {t.techDetailsAndCode(step.codeRefs.length)}
                      </button>
                      {isTechOpen && (
                        <div style={{ marginTop: 8, paddingLeft: 6 }}>
                          {step.technicalDetails && (
                            <p style={{ margin: '0 0 8px', color: 'var(--text-muted)', fontSize: 13 }}>
                              {step.technicalDetails}
                            </p>
                          )}
                          <div className="code-refs">
                            {step.codeRefs.map((ref, i) => (
                              <a
                                key={i}
                                className="code-ref-link"
                                href={buildCursorUri(ref, session.workspacePath)}
                                title={t.openInCursor}
                              >
                                <Code2 size={12} color="var(--accent)" />
                                {ref.path}
                                {ref.startLine ? `:${ref.startLine}` : ''}
                                {ref.symbol ? ` (${ref.symbol})` : ''}
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Inline Ask Box */}
                  {isAsking && (
                    <div
                      style={{
                        marginTop: 12,
                        padding: 12,
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-subtle)',
                        border: '1px solid var(--border-strong)',
                      }}
                    >
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                        {t.askPresets.map((preset) => (
                          <button
                            key={preset}
                            className="btn btn-sm"
                            onClick={() => setAskText(preset)}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      <textarea
                        className="textarea"
                        placeholder={t.askPlaceholder}
                        value={askText}
                        onChange={(e) => setAskText(e.target.value)}
                      />
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 8 }}>
                        <button className="btn btn-sm" onClick={() => setAskStepId(null)}>
                          {t.cancel}
                        </button>
                        <button
                          className="btn btn-sm btn-primary"
                          disabled={busy || !askText.trim()}
                          onClick={() =>
                            handleSubmitStepQuestion(
                              step.id,
                              `${t.stepPrefix(step.order)}: ${step.title}`
                            )
                          }
                        >
                          <Send size={12} /> {t.sendQuestion}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline Q&A history with Edit & Cancel! */}
                  {stepFeedback.length > 0 && (
                    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {stepFeedback.map((fb) => (
                        <div
                          key={fb.id}
                          className={`callout ${fb.agentReply ? 'callout-green' : 'callout-amber'}`}
                          style={{ marginTop: 0 }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'flex-start',
                              gap: 8,
                            }}
                          >
                            <div style={{ fontSize: 12.5, flex: 1 }}>
                              <strong>{t.yourQuestion}</strong> {fb.message}
                            </div>
                            {fb.status === 'pending' && (
                              <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                                <Tooltip
                                  title={t.tips.editFeedback.title}
                                  description={t.tips.editFeedback.desc}
                                >
                                  <button
                                    className="btn btn-sm"
                                    onClick={() => {
                                      setEditingFbId(fb.id);
                                      setEditingFbText(fb.message);
                                    }}
                                  >
                                    <Edit3 size={12} />
                                  </button>
                                </Tooltip>
                                <Tooltip
                                  title={t.tips.cancelFeedback.title}
                                  description={t.tips.cancelFeedback.desc}
                                >
                                  <button
                                    className="btn btn-sm btn-danger"
                                    onClick={() => handleCancelFeedback(fb.id)}
                                  >
                                    <Trash2 size={12} /> {t.cancel}
                                  </button>
                                </Tooltip>
                              </div>
                            )}
                          </div>

                          {editingFbId === fb.id && (
                            <div style={{ marginTop: 8 }}>
                              <textarea
                                className="textarea"
                                value={editingFbText}
                                onChange={(e) => setEditingFbText(e.target.value)}
                              />
                              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 6 }}>
                                <button className="btn btn-sm" onClick={() => setEditingFbId(null)}>
                                  {t.cancel}
                                </button>
                                <button
                                  className="btn btn-sm btn-primary"
                                  onClick={() => handleSaveFeedbackEdit(fb.id)}
                                >
                                  {t.save}
                                </button>
                              </div>
                            </div>
                          )}

                          {fb.agentReply ? (
                            <div style={{ marginTop: 6, fontSize: 13 }}>
                              <strong style={{ color: 'var(--green)' }}>{t.agentReply}</strong>{' '}
                              {fb.agentReply}
                            </div>
                          ) : (
                            <div style={{ marginTop: 4, fontSize: 12, color: 'var(--amber)' }}>
                              {t.awaitingCursorReply}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Blast Radius & Invariants (with Human-added Invariant builder!) */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <AlertTriangle size={17} color="var(--amber)" />
            {t.blastRadiusTitle}
          </h2>
          <Tooltip title={t.tips.addInvariant.title} description={t.tips.addInvariant.desc}>
            <button
              className="btn btn-sm"
              onClick={() => setShowAddInvariant((v) => !v)}
            >
              <Plus size={13} /> {t.addInvariantBtn}
            </button>
          </Tooltip>
        </div>

        {showAddInvariant && (
          <div
            style={{
              marginBottom: 14,
              padding: 14,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-subtle)',
              border: '1px solid var(--border-strong)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div className="grid-2">
              <input
                className="input"
                placeholder={t.addInvariantServicePh}
                value={invService}
                onChange={(e) => setInvService(e.target.value)}
              />
              <input
                className="input"
                placeholder={t.addInvariantAreaPh}
                value={invArea}
                onChange={(e) => setInvArea(e.target.value)}
              />
            </div>
            <textarea
              className="textarea"
              placeholder={t.addInvariantRulePh}
              value={invRule}
              onChange={(e) => setInvRule(e.target.value)}
            />
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                className="input"
                style={{ flex: 1, minWidth: 200 }}
                placeholder={t.addInvariantRiskPh}
                value={invBreak}
                onChange={(e) => setInvBreak(e.target.value)}
              />
              <select
                className="input"
                style={{ width: 130 }}
                value={invRisk}
                onChange={(e) => setInvRisk(e.target.value as RiskLevel)}
              >
                <option value="critical">CRITICAL</option>
                <option value="high">HIGH</option>
                <option value="medium">MEDIUM</option>
                <option value="low">LOW</option>
              </select>
              <button className="btn btn-sm" onClick={() => setShowAddInvariant(false)}>
                {t.cancel}
              </button>
              <button
                className="btn btn-sm btn-primary"
                disabled={busy || !invRule.trim()}
                onClick={handleAddInvariant}
              >
                <Plus size={12} /> {t.save}
              </button>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {session.blastRadius.map((item) => (
            <div
              key={item.id}
              style={{
                border: `1px solid ${item.humanApproved ? 'var(--green)' : 'var(--border)'}`,
                borderRadius: 'var(--radius-sm)',
                padding: '12px 14px',
                background: 'var(--bg-elevated)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className={`badge ${RISK_BADGE[item.riskLevel] || 'badge-neutral'}`}>
                    {item.riskLevel.toUpperCase()}
                  </span>
                  <span className="badge badge-neutral">{item.service}</span>
                  {item.addedByHuman && (
                    <span className="badge badge-cyan">{t.addedByYouBadge}</span>
                  )}
                  <strong>{item.area}</strong>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Tooltip
                    title={t.tips.approveInvariant.title}
                    description={t.tips.approveInvariant.desc}
                  >
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontSize: 12.5,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={item.humanApproved}
                        onChange={(e) => handleToggleInvariant(item.id, e.target.checked)}
                      />
                      {t.approveInvariant}
                    </label>
                  </Tooltip>
                  {item.addedByHuman && (
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={async () =>
                        onUpdate(await api.deleteBlastRadius(session.id, item.id))
                      }
                      aria-label={t.delete}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid-2" style={{ marginTop: 10 }}>
                <div style={{ fontSize: 13 }}>
                  <div style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                    {t.howItWorksNow}
                  </div>
                  {item.howItCurrentlyWorks}
                </div>
                <div style={{ fontSize: 13 }}>
                  <div style={{ fontSize: 11.5, color: 'var(--red)', fontWeight: 600 }}>
                    {t.whatCouldBreak}
                  </div>
                  {item.whatCouldBreak}
                </div>
              </div>

              <div className="callout callout-green" style={{ marginTop: 10 }}>
                <strong style={{ fontSize: 12 }}>{t.invariantRule}</strong>
                {item.invariant}
              </div>

              {item.dbOrApiEvidence && (
                <div style={{ marginTop: 8, fontSize: 12.5, color: 'var(--cyan)' }}>
                  <strong>{t.dbOrApiFact}</strong> {item.dbOrApiEvidence}
                </div>
              )}

              {item.codeRefs.length > 0 && (
                <div className="code-refs">
                  {item.codeRefs.map((ref, idx) => (
                    <a
                      key={idx}
                      className="code-ref-link"
                      href={buildCursorUri(ref, session.workspacePath)}
                    >
                      <Code2 size={12} /> {ref.path}
                      {ref.startLine ? `:${ref.startLine}` : ''}
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 4. Open Questions & Reversible Spec Approval */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <HelpCircle size={17} color="var(--purple)" />
            {t.openQuestionsTitle}
          </h2>
          <div style={{ display: 'flex', gap: 6 }}>
            {session.specApprovedAt ? (
              <>
                <span className="badge badge-green" style={{ padding: '5px 12px', fontSize: 12.5 }}>
                  <CheckCircle2 size={14} /> {t.specApprovedBtn}
                </span>
                <Tooltip
                  title={t.tips.unapproveSpec.title}
                  description={t.tips.unapproveSpec.desc}
                >
                  <button className="btn btn-sm" onClick={handleUnapproveSpec}>
                    <RotateCcw size={12} /> {t.unapproveSpecBtn}
                  </button>
                </Tooltip>
              </>
            ) : (
              <Tooltip title={t.tips.approveSpec.title} description={t.tips.approveSpec.desc}>
                <button className="btn btn-primary" onClick={handleApproveSpec}>
                  <CheckCircle2 size={14} /> {t.approveSpecBtn}
                </button>
              </Tooltip>
            )}
          </div>
        </div>

        {session.openQuestions.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{t.noOpenQuestions}</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {session.openQuestions.map((q) => (
              <div
                key={q.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: 14,
                  background: 'var(--bg-elevated)',
                }}
              >
                <div style={{ fontWeight: 600 }}>{q.question}</div>
                {q.context && (
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                    {q.context}
                  </div>
                )}
                <div style={{ fontSize: 12.5, marginTop: 6, color: 'var(--accent)' }}>
                  {t.agentDefaultAssumption} {q.agentDefaultAssumption}
                </div>

                {q.options && q.options.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        className={`btn btn-sm ${q.humanAnswer === opt ? 'btn-success' : ''}`}
                        onClick={() =>
                          q.humanAnswer === opt
                            ? handleClearAnswer(q.id)
                            : handleAnswerQuestion(q.id, opt)
                        }
                      >
                        {q.humanAnswer === opt ? '✓ ' : ''}
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <input
                    className="input"
                    placeholder={t.customAnswerPlaceholder}
                    value={customAnswers[q.id] ?? q.humanAnswer ?? ''}
                    onChange={(e) =>
                      setCustomAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                  />
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() =>
                      handleAnswerQuestion(q.id, customAnswers[q.id] ?? q.agentDefaultAssumption)
                    }
                  >
                    {t.save}
                  </button>
                  {q.humanAnswer && (
                    <button
                      className="btn btn-sm"
                      onClick={() => handleClearAnswer(q.id)}
                    >
                      <RotateCcw size={12} /> {t.clearAnswer}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Full Glossary Reference (with inline queued requests & Cancel!) */}
      {session.glossary.length > 0 && (
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <BookMarked size={17} color="var(--cyan)" />
              {t.glossaryTitle(session.glossary.length)}
            </h2>
            <input
              className="input"
              style={{ maxWidth: 260 }}
              placeholder={t.glossaryFilterPlaceholder}
              value={glossarySearch}
              onChange={(e) => setGlossarySearch(e.target.value)}
            />
          </div>
          <div className="grid-2">
            {filteredGlossary.map((g) => {
              const termFeedback = session.feedback.filter(
                (f) => f.targetType === 'glossary' && f.targetId === g.term
              );
              const isKnown = knownTermSet.has(g.term.toLowerCase());
              return (
                <div
                  key={g.term}
                  style={{
                    padding: 12,
                    borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${isKnown ? 'var(--green)' : 'var(--border)'}`,
                    background: 'var(--bg-elevated)',
                    opacity: isKnown ? 0.78 : 1,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <strong style={{ color: 'var(--cyan)' }}>{g.term}</strong>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <Tooltip
                        title={lang === 'ru' ? 'Я уже знаю этот термин' : 'I already know this term'}
                        description={
                          lang === 'ru'
                            ? 'Сохраняется на уровне всего рабочего пространства — в следующих задачах агент не будет заново объяснять базовые термины.'
                            : 'Saved across all tasks — agents read knownTerms via MCP and skip re-explaining basics.'
                        }
                      >
                        <button
                          className={`btn btn-sm ${isKnown ? 'btn-success' : ''}`}
                          onClick={() => handleToggleKnownTerm(g)}
                        >
                          <CheckCircle2 size={11} />
                          {isKnown
                            ? lang === 'ru'
                              ? 'Знаю ✓'
                              : 'Known ✓'
                            : lang === 'ru'
                              ? 'Знаю'
                              : 'Know it'}
                        </button>
                      </Tooltip>
                      <Tooltip
                        title={t.tips.glossarySimpler.title}
                        description={t.tips.glossarySimpler.desc}
                      >
                        <button
                          className="btn btn-sm"
                          disabled={busy}
                          onClick={() => handleAskGlossary(g)}
                        >
                          {t.simplerBtn}
                        </button>
                      </Tooltip>
                    </div>
                  </div>
                  <div style={{ fontSize: 13, marginTop: 4 }}>{g.beginnerExplanation}</div>
                  {g.analogy && (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                      <strong>{t.analogyLabel}</strong> {g.analogy}
                    </div>
                  )}

                  {termFeedback.map((fb) => (
                    <div
                      key={fb.id}
                      className={`callout ${fb.agentReply ? 'callout-green' : 'callout-amber'}`}
                      style={{ marginTop: 8, padding: '8px 10px' }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <span style={{ fontSize: 12 }}>
                          {fb.agentReply ? fb.agentReply : t.awaitingCursorReply}
                        </span>
                        {fb.status === 'pending' && (
                          <Tooltip
                            title={t.tips.cancelFeedback.title}
                            description={t.tips.cancelFeedback.desc}
                          >
                            <button
                              className="btn btn-sm btn-danger"
                              onClick={() => handleCancelFeedback(fb.id)}
                            >
                              <Trash2 size={11} /> {t.cancel}
                            </button>
                          </Tooltip>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
