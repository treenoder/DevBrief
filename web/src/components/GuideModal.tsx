import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Keyboard,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import type { Translations } from '../i18n';

interface GuideModalProps {
  open: boolean;
  t: Translations;
  onClose: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ open, t, onClose }) => {
  const [section, setSection] = useState<'tutorial' | 'prompts' | 'shortcuts'>('tutorial');
  const [stepIdx, setStepIdx] = useState(0);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  if (!open) return null;

  const step = t.guideSteps[stepIdx] || t.guideSteps[0];

  const handleCopy = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      window.prompt('Copy prompt:', text);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="guide-modal" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="guide-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BookOpen size={18} color="var(--accent)" />
              <h2 style={{ margin: 0, fontSize: 17 }}>{t.guideModalTitle}</h2>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 3 }}>
              {t.guideModalSubtitle}
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose} aria-label={t.close}>
            <X size={15} />
          </button>
        </div>

        <div className="guide-tabs">
          <button
            className={`btn btn-sm ${section === 'tutorial' ? 'btn-primary' : ''}`}
            onClick={() => setSection('tutorial')}
          >
            <Sparkles size={13} /> Mini-Tutorial ({stepIdx + 1}/{t.guideSteps.length})
          </button>
          <button
            className={`btn btn-sm ${section === 'prompts' ? 'btn-primary' : ''}`}
            onClick={() => setSection('prompts')}
          >
            <Terminal size={13} /> {t.guidePromptsTitle}
          </button>
          <button
            className={`btn btn-sm ${section === 'shortcuts' ? 'btn-primary' : ''}`}
            onClick={() => setSection('shortcuts')}
          >
            <Keyboard size={13} /> {t.guideShortcutsTitle}
          </button>
        </div>

        <div className="guide-body">
          {section === 'tutorial' && (
            <div>
              {/* Stepper Pills */}
              <div className="guide-stepper">
                {t.guideSteps.map((st, idx) => (
                  <button
                    key={idx}
                    className={`guide-step-pill ${idx === stepIdx ? 'active' : idx < stepIdx ? 'done' : ''}`}
                    onClick={() => setStepIdx(idx)}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>

              <h3 style={{ margin: '14px 0 4px', fontSize: 16 }}>{step.title}</h3>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
                {step.subtitle}
              </div>

              <ul className="guide-bullets">
                {step.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>

              <div className="callout callout-green" style={{ marginTop: 14 }}>
                {step.callout}
              </div>

              {stepIdx === t.guideSteps.length - 1 && (
                <div style={{ marginTop: 16 }}>
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() => setSection('prompts')}
                  >
                    <Terminal size={13} /> {t.guidePromptsTitle} →
                  </button>
                </div>
              )}
            </div>
          )}

          {section === 'prompts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {t.guidePrompts.map((p, idx) => (
                <div key={idx} className="queue-item">
                  <div className="queue-item-top">
                    <div>
                      <strong style={{ fontSize: 13.5 }}>{p.label}</strong>
                      <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{p.when}</div>
                    </div>
                    <button
                      className={`btn btn-sm ${copiedIdx === idx ? 'btn-success' : 'btn-primary'}`}
                      onClick={() => handleCopy(p.text, idx)}
                    >
                      {copiedIdx === idx ? <Check size={12} /> : <Copy size={12} />}
                      {copiedIdx === idx ? t.copied : t.copy}
                    </button>
                  </div>
                  <div className="prompt-preview-box" style={{ marginTop: 8 }}>
                    {p.text}
                  </div>
                </div>
              ))}
            </div>
          )}

          {section === 'shortcuts' && (
            <div className="shortcuts-list">
              {t.guideShortcuts.map((sc, idx) => (
                <div key={idx} className="shortcut-row">
                  <kbd className="kbd">{sc.keys}</kbd>
                  <span>{sc.desc}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="guide-footer">
          {section === 'tutorial' ? (
            <>
              <button
                className="btn btn-sm"
                disabled={stepIdx === 0}
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft size={13} /> {t.guidePrev}
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                {stepIdx < t.guideSteps.length - 1 ? (
                  <button
                    className="btn btn-sm btn-primary"
                    onClick={() => setStepIdx((i) => Math.min(t.guideSteps.length - 1, i + 1))}
                  >
                    {t.guideNext} <ChevronRight size={13} />
                  </button>
                ) : (
                  <button className="btn btn-sm btn-primary" onClick={onClose}>
                    {t.guideDone}
                  </button>
                )}
              </div>
            </>
          ) : (
            <div style={{ marginLeft: 'auto' }}>
              <button className="btn btn-sm btn-primary" onClick={onClose}>
                {t.close}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
