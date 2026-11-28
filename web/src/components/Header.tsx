import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  GitPullRequest,
  Globe,
  HelpCircle,
  Inbox,
  Link2,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  StickyNote,
  Sun,
  X,
} from 'lucide-react';
import type { DevBriefSession, SessionPhase } from '../types';
import { buildLocalizedCursorPrompt, type Lang, type Translations } from '../i18n';
import {
  api,
  buildMarkdownReport,
  detectTrackerLabel,
  exportHtmlUrl,
  resolveClientWorkItemUrl,
  type DevBriefConfig,
} from '../api';
import { Tooltip } from './Tooltip';

export type ActiveTab = 'onboarding' | 'review' | 'verification';

interface HeaderProps {
  session: DevBriefSession;
  config: DevBriefConfig;
  activeTab: ActiveTab;
  theme: 'dark' | 'light';
  lang: Lang;
  t: Translations;
  sidebarCollapsed: boolean;
  onTabChange: (tab: ActiveTab) => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
  onToggleSidebar: () => void;
  onOpenQueue: () => void;
  onOpenNotes: () => void;
  onOpenGuide: () => void;
  onUpdateSession: (session: DevBriefSession) => void;
  onUpdateConfig: (config: DevBriefConfig) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
}

const PHASE_STEPS: SessionPhase[] = [
  'onboarding',
  'spec_approved',
  'implementing',
  'review',
  'verification',
  'done',
];

export const Header: React.FC<HeaderProps> = ({
  session,
  config,
  activeTab,
  theme,
  lang,
  t,
  sidebarCollapsed,
  onTabChange,
  onToggleTheme,
  onToggleLang,
  onToggleSidebar,
  onOpenQueue,
  onOpenNotes,
  onOpenGuide,
  onUpdateSession,
  onUpdateConfig,
  onNotify,
}) => {
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);
  const [trackerModalOpen, setTrackerModalOpen] = useState(false);
  const [tplInput, setTplInput] = useState(config.workItemUrlTemplate || '');
  const [labelInput, setLabelInput] = useState(config.workItemLabel || '');
  const [directUrlInput, setDirectUrlInput] = useState(session.pbiUrl || '');

  const effectiveWorkItemUrl = resolveClientWorkItemUrl(session, config);
  const trackerLabel = effectiveWorkItemUrl
    ? detectTrackerLabel(effectiveWorkItemUrl, config.workItemLabel)
    : undefined;

  const openTrackerSettings = () => {
    setTplInput(config.workItemUrlTemplate || '');
    setLabelInput(config.workItemLabel || '');
    setDirectUrlInput(session.pbiUrl || '');
    setTrackerModalOpen(true);
  };

  const handleSaveTrackerSettings = async () => {
    const savedCfg = await api.saveConfig({
      workItemUrlTemplate: tplInput.trim(),
      workItemLabel: labelInput.trim(),
    });
    onUpdateConfig(savedCfg);
    if (directUrlInput.trim() !== (session.pbiUrl || '')) {
      const updated = await api.updateSessionMeta(session.id, {
        pbiUrl: directUrlInput.trim() || null,
      });
      onUpdateSession(updated);
    }
    setTrackerModalOpen(false);
    onNotify(
      lang === 'ru' ? 'Настройки ссылки трекера сохранены.' : 'Work item URL settings saved.',
      'success'
    );
  };

  const pendingQuestions = session.feedback.filter((f) => f.status === 'pending').length;
  const reviewPending = session.reviewCards.filter((c) => c.humanVerdict === 'pending').length;
  const reviewActions = session.reviewCards.filter(
    (c) => c.humanVerdict === 'request_change' || c.humanVerdict === 'ask_why'
  ).length;
  const rechecks = session.verificationScenarios.filter((v) => v.humanVerdict === 'recheck').length;
  const approvedDocs = session.docUpdates.filter((d) => d.status === 'approved').length;
  const totalQueued = pendingQuestions + reviewActions + rechecks + approvedDocs;

  const verTotal = session.verificationScenarios.length;
  const verVerified = session.verificationScenarios.filter((v) => v.humanVerdict === 'verified').length;

  const currentPhaseIdx = PHASE_STEPS.indexOf(session.phase);

  const handleCopyPrompt = async () => {
    const prompt = buildLocalizedCursorPrompt(session, lang);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      onNotify(t.toastCopiedPrompt, 'success');
      setTimeout(() => setCopiedPrompt(false), 2200);
    } catch {
      window.prompt(t.promptForCursor, prompt);
    }
  };

  const handleExportMarkdown = async () => {
    const md = buildMarkdownReport(session, config);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedReport(true);
      onNotify(t.toastCopiedReport, 'success');
      setTimeout(() => setCopiedReport(false), 2200);
    } catch {
      window.prompt('Markdown report:', md);
    }
  };

  return (
    <header className="top-header">
      <div className="header-row">
        <div className="header-title-wrap">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Tooltip title="Sidebar" description={t.toggleSidebarTip} shortcut="[">
              <button
                className="btn btn-sm"
                onClick={onToggleSidebar}
                aria-label="Toggle sidebar"
              >
                {sidebarCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
              </button>
            </Tooltip>
            <h1>{session.title}</h1>
          </div>

          <div className="header-badges">
            <span className="badge badge-accent">{session.pbiId || session.id}</span>

            {effectiveWorkItemUrl ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <a
                  href={effectiveWorkItemUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="badge badge-neutral"
                  style={{ color: 'var(--accent)' }}
                  title={effectiveWorkItemUrl}
                >
                  {trackerLabel} <ExternalLink size={11} />
                </a>
                <Tooltip
                  title={lang === 'ru' ? 'Настроить домен трекера' : 'Configure Tracker Domain'}
                  description={
                    lang === 'ru'
                      ? 'Задай свой корпоративный домен/шаблон URL для DevOps/Jira (с {id} или {num}) или прямую ссылку на эту задачу.'
                      : 'Configure your company DevOps/Jira domain template (using {id} or {num}) or override the URL for this session.'
                  }
                >
                  <button
                    className="btn btn-sm"
                    style={{ padding: '2px 6px' }}
                    onClick={openTrackerSettings}
                    aria-label="Configure tracker URL"
                  >
                    <Link2 size={11} />
                  </button>
                </Tooltip>
              </span>
            ) : (
              <Tooltip
                title={lang === 'ru' ? 'Привязать домен DevOps / трекера' : 'Link DevOps / Tracker URL'}
                description={
                  lang === 'ru'
                    ? 'Укажи шаблон корпоративного домена (например https://devops.mycompany.com/Org/Proj/_workitems/edit/{num}) один раз — ссылки появятся для всех PBI автоматически.'
                    : 'Set your company DevOps/Jira URL template once (e.g. https://devops.company.com/Org/Proj/_workitems/edit/{num}) to auto-link all sessions.'
                }
              >
                <button
                  className="badge badge-neutral"
                  style={{ cursor: 'pointer', color: 'var(--text-muted)' }}
                  onClick={openTrackerSettings}
                >
                  <Link2 size={11} />
                  {lang === 'ru' ? 'Настроить ссылку DevOps / трекера' : 'Set DevOps / Tracker URL'}
                </button>
              </Tooltip>
            )}

            {/* Compact Phase Stepper */}
            <div className="phase-stepper" aria-label="Session lifecycle phase">
              {PHASE_STEPS.map((ph, idx) => (
                <Tooltip
                  key={ph}
                  title={t.phases[ph]}
                  description={t.phaseDescriptions[ph]}
                >
                  <span
                    className={`phase-pill ${
                      idx === currentPhaseIdx
                        ? 'current'
                        : idx < currentPhaseIdx
                          ? 'passed'
                          : ''
                    }`}
                  >
                    {t.phases[ph]}
                  </span>
                </Tooltip>
              ))}
            </div>

            {/* Clickable Pending Agent Queue badge — lets user inspect & CANCEL anything! */}
            {totalQueued > 0 && (
              <Tooltip
                title={t.tips.agentQueue.title}
                description={t.tips.agentQueue.desc}
                shortcut="Q"
              >
                <button className="badge-btn badge-amber" onClick={onOpenQueue}>
                  <Inbox size={12} />
                  {t.waitingAgent}: {totalQueued} ({t.edit} / {t.cancel})
                </button>
              </Tooltip>
            )}
          </div>
        </div>

        <div className="header-actions">
          <Tooltip
            title={t.tips.agentQueue.title}
            description={t.tips.agentQueue.desc}
            shortcut="Q"
          >
            <button
              className={`btn ${totalQueued > 0 ? 'btn-warning' : ''}`}
              onClick={onOpenQueue}
            >
              <Inbox size={14} />
              {t.agentQueueBtn}
              {totalQueued > 0 && <span className="btn-counter">{totalQueued}</span>}
            </button>
          </Tooltip>

          <Tooltip
            title={t.tips.promptForCursor.title}
            description={t.tips.promptForCursor.desc}
          >
            <button className="btn btn-primary" onClick={handleCopyPrompt}>
              {copiedPrompt ? <Check size={14} /> : <Copy size={14} />}
              {copiedPrompt ? t.promptCopied : t.promptForCursor}
            </button>
          </Tooltip>

          <Tooltip
            title={lang === 'ru' ? 'Заметки и таймлайн' : 'Scratchpad & Timeline'}
            description={
              lang === 'ru'
                ? 'Личный блокнот по задаче + хронология событий, чтобы мгновенно вспомнить «где я остановился».'
                : 'Personal PBI notes + recent activity timeline so you can resume context in seconds.'
            }
            shortcut="N"
          >
            <button className="btn" onClick={onOpenNotes}>
              <StickyNote size={14} color={session.humanNotes?.trim() ? 'var(--purple)' : undefined} />
              {lang === 'ru' ? 'Заметки' : 'Notes'}
            </button>
          </Tooltip>

          <Tooltip title={t.tips.exportReport.title} description={t.tips.exportReport.desc}>
            <button className="btn" onClick={handleExportMarkdown}>
              {copiedReport ? <Check size={14} /> : <FileDown size={14} />}
              {copiedReport ? t.exportReportCopied : t.exportReportBtn}
            </button>
          </Tooltip>

          <Tooltip
            title={lang === 'ru' ? 'Скачать автономный HTML-отчёт' : 'Download Standalone HTML Pack'}
            description={
              lang === 'ru'
                ? 'Сохраняет один самодостаточный .html файл со встроенными скриншотами, SQL и ревью — удобно прикрепить к PBI в Azure DevOps или скинуть QA.'
                : 'Downloads one self-contained .html file with base64-embedded screenshots, SQL proofs, and review cards — ideal for attaching to Azure DevOps or sharing with QA.'
            }
          >
            <a className="btn" href={exportHtmlUrl(session.id)} download>
              <Download size={14} />
              HTML
            </a>
          </Tooltip>

          <Tooltip title={t.tips.guide.title} description={t.tips.guide.desc} shortcut="?">
            <button className="btn" onClick={onOpenGuide}>
              <HelpCircle size={14} />
              {t.guideBtn}
            </button>
          </Tooltip>

          <Tooltip title={t.tips.langSwitch.title} description={t.tips.langSwitch.desc}>
            <button className="btn" onClick={onToggleLang}>
              <Globe size={14} />
              {lang.toUpperCase()}
            </button>
          </Tooltip>

          <Tooltip title={t.tips.themeSwitch.title} description={t.tips.themeSwitch.desc}>
            <button className="btn" onClick={onToggleTheme} aria-label={t.toggleTheme}>
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </Tooltip>
        </div>
      </div>

      {session.agentActivity && (
        <div className="agent-banner">
          <span className="pulse-dot" />
          <strong>{t.agentWorking}</strong> {session.agentActivity}
        </div>
      )}

      <nav className="tab-bar">
        <Tooltip
          title={t.tips.tabOnboarding.title}
          description={t.tips.tabOnboarding.desc}
          shortcut="1"
        >
          <button
            className={`tab-btn ${activeTab === 'onboarding' ? 'active' : ''}`}
            onClick={() => onTabChange('onboarding')}
          >
            <BookOpen size={15} />
            {t.tabOnboarding}
            <span className="tab-count">
              {session.walkthrough.filter((w) => w.humanUnderstood).length}/
              {session.walkthrough.length}
            </span>
          </button>
        </Tooltip>

        <Tooltip
          title={t.tips.tabReview.title}
          description={t.tips.tabReview.desc}
          shortcut="2"
        >
          <button
            className={`tab-btn ${activeTab === 'review' ? 'active' : ''}`}
            onClick={() => onTabChange('review')}
          >
            <GitPullRequest size={15} />
            {t.tabReview}
            <span className="tab-count">
              {reviewPending > 0 ? t.newCount(reviewPending) : session.reviewCards.length}
            </span>
          </button>
        </Tooltip>

        <Tooltip
          title={t.tips.tabVerification.title}
          description={t.tips.tabVerification.desc}
          shortcut="3"
        >
          <button
            className={`tab-btn ${activeTab === 'verification' ? 'active' : ''}`}
            onClick={() => onTabChange('verification')}
          >
            <ShieldCheck size={15} />
            {t.tabVerification}
            <span className="tab-count">
              {verVerified}/{verTotal}
            </span>
          </button>
        </Tooltip>
      </nav>

      {trackerModalOpen && (
        <div className="modal-backdrop" onClick={() => setTrackerModalOpen(false)}>
          <div
            className="guide-modal"
            style={{ width: 'min(580px, 94vw)' }}
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="guide-header">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Link2 size={17} color="var(--accent)" />
                  <h2 style={{ margin: 0, fontSize: 16 }}>
                    {lang === 'ru'
                      ? 'Ссылка на задачу (свой домен DevOps / Jira)'
                      : 'Work Item Link (Custom DevOps / Tracker Domain)'}
                  </h2>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                  {lang === 'ru'
                    ? 'Шаблон сохраняется локально в ~/.devbrief/data/config.json и работает для всех PBI.'
                    : 'Template is saved locally in ~/.devbrief/data/config.json and applies to all sessions.'}
                </div>
              </div>
              <button className="btn btn-sm" onClick={() => setTrackerModalOpen(false)}>
                <X size={14} />
              </button>
            </div>

            <div className="guide-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  {lang === 'ru'
                    ? 'Глобальный шаблон URL (поддерживает {num} — только цифры и {id} — полный ID)'
                    : 'Global URL template (supports {num} for digits only and {id} for full ticket ID)'}
                </label>
                <input
                  className="input"
                  placeholder="https://devops.mycompany.com/Collection/Project/_workitems/edit/{num}"
                  value={tplInput}
                  onChange={(e) => setTplInput(e.target.value)}
                />
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 5 }}>
                  {lang === 'ru'
                    ? 'Примеры: https://tfs.corp.local/Default/App/_workitems/edit/{num}  •  https://jira.corp.com/browse/{id}'
                    : 'Examples: https://tfs.corp.local/Default/App/_workitems/edit/{num}  •  https://jira.corp.com/browse/{id}'}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  {lang === 'ru'
                    ? 'Название кнопки (опционально, по умолчанию берётся из домена)'
                    : 'Custom badge label (optional — defaults to detected domain/tracker)'}
                </label>
                <input
                  className="input"
                  placeholder={lang === 'ru' ? 'Например: Corp DevOps или Jira' : 'e.g. Corp DevOps or Jira'}
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                  {lang === 'ru'
                    ? `Прямая ссылка только для этой сессии (${session.pbiId || session.id}, опционально)`
                    : `Direct URL override for this session only (${session.pbiId || session.id}, optional)`}
                </label>
                <input
                  className="input"
                  placeholder="https://..."
                  value={directUrlInput}
                  onChange={(e) => setDirectUrlInput(e.target.value)}
                />
              </div>
            </div>

            <div className="guide-footer">
              <button
                className="btn btn-sm"
                onClick={() => {
                  setTplInput('');
                  setLabelInput('');
                  setDirectUrlInput('');
                }}
              >
                {t.reset}
              </button>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn btn-sm" onClick={() => setTrackerModalOpen(false)}>
                  {t.cancel}
                </button>
                <button className="btn btn-sm btn-primary" onClick={handleSaveTrackerSettings}>
                  {t.save}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
