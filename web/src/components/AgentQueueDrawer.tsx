import React, { useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Inbox,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { DevBriefSession } from '../types';
import { buildLocalizedCursorPrompt, type Lang, type Translations } from '../i18n';
import { api } from '../api';
import { Tooltip } from './Tooltip';
import type { ActiveTab } from './Header';

interface AgentQueueDrawerProps {
  open: boolean;
  session: DevBriefSession;
  lang: Lang;
  t: Translations;
  onClose: () => void;
  onUpdate: (session: DevBriefSession) => void;
  onJumpTab: (tab: ActiveTab) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
}

export const AgentQueueDrawer: React.FC<AgentQueueDrawerProps> = ({
  open,
  session,
  lang,
  t,
  onClose,
  onUpdate,
  onJumpTab,
  onNotify,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [generalText, setGeneralText] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  if (!open) return null;

  const pendingFeedback = session.feedback.filter((f) => f.status === 'pending');
  const reviewActions = session.reviewCards.filter(
    (c) => c.humanVerdict === 'ask_why' || c.humanVerdict === 'request_change'
  );
  const rechecks = session.verificationScenarios.filter((v) => v.humanVerdict === 'recheck');
  const approvedDocs = session.docUpdates.filter((d) => d.status === 'approved');

  const totalCount =
    pendingFeedback.length + reviewActions.length + rechecks.length + approvedDocs.length;

  const promptPreview = buildLocalizedCursorPrompt(session, lang);

  const handleCancelFeedback = async (id: string) => {
    const updated = await api.deleteFeedback(session.id, id);
    onUpdate(updated);
    onNotify(t.toastQuestionCancelled, 'info');
  };

  const handleSaveEdit = async (id: string) => {
    if (!editText.trim()) return;
    const updated = await api.updateFeedback(session.id, id, { message: editText.trim() });
    onUpdate(updated);
    setEditingId(null);
    setEditText('');
    onNotify(t.toastQuestionUpdated, 'success');
  };

  const handleAddGeneral = async () => {
    if (!generalText.trim()) return;
    const updated = await api.submitFeedback(session.id, {
      targetType: 'general',
      targetLabel: 'General',
      kind: 'question',
      message: generalText.trim(),
    });
    onUpdate(updated);
    setGeneralText('');
    onNotify(t.toastQuestionQueued, 'info');
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(promptPreview);
      setCopiedPrompt(true);
      onNotify(t.toastCopiedPrompt, 'success');
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      window.prompt(t.promptForCursor, promptPreview);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer-panel" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Inbox size={18} color="var(--amber)" />
              <h2 style={{ margin: 0, fontSize: 16 }}>{t.queueTitle}</h2>
              <span className={`badge ${totalCount > 0 ? 'badge-amber' : 'badge-green'}`}>
                {totalCount}
              </span>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              {t.queueSubtitle}
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose} aria-label={t.close}>
            <X size={15} />
          </button>
        </div>

        <div className="drawer-body">
          {/* Add General Question */}
          <div className="queue-box">
            <div className="queue-section-title">{t.queueAddGeneralTitle}</div>
            <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
              <input
                className="input"
                placeholder={t.queueAddGeneralPlaceholder}
                value={generalText}
                onChange={(e) => setGeneralText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddGeneral()}
              />
              <button
                className="btn btn-sm btn-primary"
                disabled={!generalText.trim()}
                onClick={handleAddGeneral}
              >
                <Plus size={13} /> {t.queueAddGeneralBtn}
              </button>
            </div>
          </div>

          {totalCount === 0 ? (
            <div className="empty-state" style={{ padding: '28px 16px' }}>
              <Check size={24} color="var(--green)" />
              <div style={{ marginTop: 6 }}>{t.queueEmpty}</div>
            </div>
          ) : (
            <>
              {/* Pending Questions */}
              {pendingFeedback.length > 0 && (
                <div className="queue-section">
                  <div className="queue-section-title">
                    {t.queueSectionQuestions} ({pendingFeedback.length})
                  </div>
                  {pendingFeedback.map((fb) => (
                    <div key={fb.id} className="queue-item">
                      <div className="queue-item-top">
                        <span className="badge badge-amber">
                          {fb.targetLabel || fb.targetType}
                        </span>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <Tooltip
                            title={t.tips.editFeedback.title}
                            description={t.tips.editFeedback.desc}
                          >
                            <button
                              className="btn btn-sm"
                              onClick={() => {
                                setEditingId(fb.id);
                                setEditText(fb.message);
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
                      </div>
                      {editingId === fb.id ? (
                        <div style={{ marginTop: 8 }}>
                          <textarea
                            className="textarea"
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                          />
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, marginTop: 6 }}>
                            <button className="btn btn-sm" onClick={() => setEditingId(null)}>
                              {t.cancel}
                            </button>
                            <button
                              className="btn btn-sm btn-primary"
                              onClick={() => handleSaveEdit(fb.id)}
                            >
                              {t.save}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ fontSize: 13, marginTop: 6 }}>{fb.message}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Review Action Items */}
              {reviewActions.length > 0 && (
                <div className="queue-section">
                  <div className="queue-section-title">
                    {t.queueSectionReview} ({reviewActions.length})
                  </div>
                  {reviewActions.map((card) => (
                    <div key={card.id} className="queue-item">
                      <div className="queue-item-top">
                        <span
                          className={`badge ${
                            card.humanVerdict === 'request_change' ? 'badge-red' : 'badge-amber'
                          }`}
                        >
                          {card.humanVerdict === 'request_change' ? t.verdictFix : t.verdictAskWhy}
                        </span>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            className="btn btn-sm"
                            onClick={() => {
                              onJumpTab('review');
                              onClose();
                            }}
                          >
                            {t.queueJumpToTab}
                          </button>
                          <Tooltip
                            title={t.tips.resetVerdict.title}
                            description={t.tips.resetVerdict.desc}
                          >
                            <button
                              className="btn btn-sm"
                              onClick={async () => {
                                onUpdate(
                                  await api.setReviewVerdict(session.id, card.id, 'pending', '')
                                );
                                onNotify(t.toastVerdictReset, 'info');
                              }}
                            >
                              <RotateCcw size={12} /> {t.reset}
                            </button>
                          </Tooltip>
                        </div>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 13, marginTop: 6 }}>{card.title}</div>
                      {card.humanComment && (
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 3 }}>
                          {card.humanComment}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Verification Rechecks */}
              {rechecks.length > 0 && (
                <div className="queue-section">
                  <div className="queue-section-title">
                    {t.queueSectionRecheck} ({rechecks.length})
                  </div>
                  {rechecks.map((sc) => (
                    <div key={sc.id} className="queue-item">
                      <div className="queue-item-top">
                        <span className="badge badge-amber">{t.verdictRecheck}</span>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            className="btn btn-sm"
                            onClick={() => {
                              onJumpTab('verification');
                              onClose();
                            }}
                          >
                            {t.queueJumpToTab}
                          </button>
                          <button
                            className="btn btn-sm"
                            onClick={async () => {
                              onUpdate(
                                await api.setVerificationVerdict(session.id, sc.id, 'pending', '')
                              );
                              onNotify(t.toastVerdictReset, 'info');
                            }}
                          >
                            <RotateCcw size={12} /> {t.reset}
                          </button>
                        </div>
                      </div>
                      <div style={{ fontWeight: 600, fontSize: 13, marginTop: 6 }}>{sc.title}</div>
                      {sc.humanComment && (
                        <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 3 }}>
                          {sc.humanComment}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Approved Doc Updates */}
              {approvedDocs.length > 0 && (
                <div className="queue-section">
                  <div className="queue-section-title">
                    {t.queueSectionDocs} ({approvedDocs.length})
                  </div>
                  {approvedDocs.map((doc) => (
                    <div key={doc.id} className="queue-item">
                      <div className="queue-item-top">
                        <code style={{ fontSize: 12 }}>{doc.docPath}</code>
                        <button
                          className="btn btn-sm"
                          onClick={async () => {
                            onUpdate(await api.setDocUpdateStatus(session.id, doc.id, 'proposed'));
                          }}
                        >
                          <RotateCcw size={12} /> {t.undo}
                        </button>
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
                        {doc.proposedChange}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Prompt Preview & Copy */}
        <div className="drawer-footer">
          <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 6 }}>
            {t.queuePromptPreview}
          </div>
          <div className="prompt-preview-box">{promptPreview}</div>
          <button
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', marginTop: 10 }}
            onClick={handleCopyPrompt}
          >
            {copiedPrompt ? <Check size={14} /> : <Copy size={14} />}
            {copiedPrompt ? t.promptCopied : t.promptForCursor}
          </button>
        </div>
      </aside>
    </div>
  );
};
