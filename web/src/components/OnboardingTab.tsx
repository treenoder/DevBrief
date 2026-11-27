import React, { useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  HelpCircle,
  Layers,
  MessageSquarePlus,
  Send,
  Sparkles,
} from 'lucide-react';
import type { DevBriefSession, GlossaryTerm } from '../types';
import type { Translations } from '../i18n';
import { api, buildCursorUri } from '../api';
import { MermaidView } from './MermaidView';
import { GlossaryText } from './GlossaryText';

interface OnboardingTabProps {
  session: DevBriefSession;
  theme: 'dark' | 'light';
  t: Translations;
  onUpdate: (session: DevBriefSession) => void;
}

const RISK_BADGE: Record<string, string> = {
  critical: 'badge-red',
  high: 'badge-amber',
  medium: 'badge-accent',
  low: 'badge-neutral',
};

export const OnboardingTab: React.FC<OnboardingTabProps> = ({ session, theme, t, onUpdate }) => {
  const [diagramMode, setDiagramMode] = useState<'both' | 'asis' | 'tobe'>('both');
  const [expandedTech, setExpandedTech] = useState<Record<string, boolean>>({});
  const [selectedGlossary, setSelectedGlossary] = useState<GlossaryTerm | null>(null);
  const [askStepId, setAskStepId] = useState<string | null>(null);
  const [askText, setAskText] = useState('');
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});
  const [glossarySearch, setGlossarySearch] = useState('');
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
      onUpdate(updated);
      setAskText('');
      setAskStepId(null);
    } finally {
      setBusy(false);
    }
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
      onUpdate(updated);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleInvariant = async (id: string, approved: boolean) => {
    onUpdate(await api.updateBlastRadius(session.id, { id, humanApproved: approved }));
  };

  const handleAnswerQuestion = async (id: string, answer: string) => {
    if (!answer.trim()) return;
    onUpdate(await api.answerOpenQuestion(session.id, id, answer.trim()));
  };

  const handleApproveSpec = async () => {
    onUpdate(await api.approveSpec(session.id));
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

  return (
    <div className="content-container">
      {/* 1. Executive Overview */}
      {session.overview && (
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Layers size={17} color="var(--accent)" />
              {t.oneScreenMap}
            </h2>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {session.overview.affectedServices.map((svc) => (
                <span key={svc} className="badge badge-purple">
                  {svc}
                </span>
              ))}
            </div>
          </div>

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

          {/* AS-IS / TO-BE Mermaid Diagrams */}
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
                    <MermaidView code={session.overview.asIsMermaid} theme={theme} />
                  </div>
                )}
                {session.overview.toBeMermaid && diagramMode !== 'asis' && (
                  <div>
                    <div className="badge badge-green" style={{ marginBottom: 6 }}>
                      {t.toBeBadge}
                    </div>
                    <MermaidView code={session.overview.toBeMermaid} theme={theme} />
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ color: 'var(--cyan)', fontSize: 15 }}>
              {t.termLabel}: {selectedGlossary.term}
            </strong>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                className="btn btn-sm"
                disabled={busy}
                onClick={() => handleAskGlossary(selectedGlossary)}
              >
                <HelpCircle size={12} /> {t.explainEvenSimpler}
              </button>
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
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span className="badge badge-accent">{t.stepPrefix(step.order)}</span>
                        {step.service && <span className="badge badge-neutral">{step.service}</span>}
                        <strong style={{ fontSize: 15 }}>{step.title}</strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <button
                        className={`btn btn-sm ${step.humanUnderstood ? 'btn-success' : ''}`}
                        disabled={busy}
                        onClick={() => handleToggleStep(step.id, !step.humanUnderstood)}
                      >
                        <CheckCircle2 size={13} />
                        {step.humanUnderstood ? t.understood : t.markUnderstood}
                      </button>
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
                            handleSubmitStepQuestion(step.id, `${t.stepPrefix(step.order)}: ${step.title}`)
                          }
                        >
                          <Send size={12} /> {t.sendQuestion}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Inline Q&A history for this step */}
                  {stepFeedback.length > 0 && (
                    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {stepFeedback.map((fb) => (
                        <div
                          key={fb.id}
                          className={`callout ${fb.agentReply ? 'callout-green' : 'callout-amber'}`}
                          style={{ marginTop: 0 }}
                        >
                          <div style={{ fontSize: 12.5 }}>
                            <strong>{t.yourQuestion}</strong> {fb.message}
                          </div>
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

      {/* 3. Blast Radius & Invariants */}
      {session.blastRadius.length > 0 && (
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <AlertTriangle size={17} color="var(--amber)" />
              {t.blastRadiusTitle}
            </h2>
          </div>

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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className={`badge ${RISK_BADGE[item.riskLevel] || 'badge-neutral'}`}>
                      {item.riskLevel.toUpperCase()}
                    </span>
                    <span className="badge badge-neutral">{item.service}</span>
                    <strong>{item.area}</strong>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={item.humanApproved}
                      onChange={(e) => handleToggleInvariant(item.id, e.target.checked)}
                    />
                    {t.approveInvariant}
                  </label>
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
      )}

      {/* 4. Open Questions & Spec Handoff */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            <HelpCircle size={17} color="var(--purple)" />
            {t.openQuestionsTitle}
          </h2>
          <button
            className={`btn ${session.specApprovedAt ? 'btn-success' : 'btn-primary'}`}
            onClick={handleApproveSpec}
          >
            <CheckCircle2 size={14} />
            {session.specApprovedAt ? t.specApprovedBtn : t.approveSpecBtn}
          </button>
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
                        onClick={() => handleAnswerQuestion(q.id, opt)}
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
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Full Glossary Reference */}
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
            {filteredGlossary.map((g) => (
              <div
                key={g.term}
                style={{
                  padding: 12,
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border)',
                  background: 'var(--bg-elevated)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ color: 'var(--cyan)' }}>{g.term}</strong>
                  <button className="btn btn-sm" onClick={() => handleAskGlossary(g)}>
                    {t.simplerBtn}
                  </button>
                </div>
                <div style={{ fontSize: 13, marginTop: 4 }}>{g.beginnerExplanation}</div>
                {g.analogy && (
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                    <strong>{t.analogyLabel}</strong> {g.analogy}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
