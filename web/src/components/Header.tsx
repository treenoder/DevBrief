import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  GitPullRequest,
  Globe,
  HelpCircle,
  Inbox,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { DevBriefSession, SessionPhase } from '../types';
import { buildLocalizedCursorPrompt, type Lang, type Translations } from '../i18n';
import { buildMarkdownReport } from '../api';
import { Tooltip } from './Tooltip';

export type ActiveTab = 'onboarding' | 'review' | 'verification';

interface HeaderProps {
  session: DevBriefSession;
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
  onOpenGuide: () => void;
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
  onOpenGuide,
  onNotify,
}) => {
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedReport, setCopiedReport] = useState(false);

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
    const md = buildMarkdownReport(session);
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

            {session.pbiUrl && (
              <a
                href={session.pbiUrl}
                target="_blank"
                rel="noreferrer"
                className="badge badge-neutral"
                style={{ color: 'var(--accent)' }}
              >
                Azure DevOps <ExternalLink size={11} />
              </a>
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

          <Tooltip title={t.tips.exportReport.title} description={t.tips.exportReport.desc}>
            <button className="btn" onClick={handleExportMarkdown}>
              {copiedReport ? <Check size={14} /> : <FileDown size={14} />}
              {copiedReport ? t.exportReportCopied : t.exportReportBtn}
            </button>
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
    </header>
  );
};
