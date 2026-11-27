import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  GitPullRequest,
  Globe,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { DevBriefSession } from '../types';
import { buildLocalizedCursorPrompt, type Lang, type Translations } from '../i18n';

export type ActiveTab = 'onboarding' | 'review' | 'verification';

interface HeaderProps {
  session: DevBriefSession;
  activeTab: ActiveTab;
  theme: 'dark' | 'light';
  lang: Lang;
  t: Translations;
  onTabChange: (tab: ActiveTab) => void;
  onToggleTheme: () => void;
  onToggleLang: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  session,
  activeTab,
  theme,
  lang,
  t,
  onTabChange,
  onToggleTheme,
  onToggleLang,
}) => {
  const [copied, setCopied] = useState(false);

  const pendingQuestions = session.feedback.filter((f) => f.status === 'pending').length;
  const reviewPending = session.reviewCards.filter((c) => c.humanVerdict === 'pending').length;
  const reviewActions = session.reviewCards.filter(
    (c) => c.humanVerdict === 'request_change' || c.humanVerdict === 'ask_why'
  ).length;
  const verTotal = session.verificationScenarios.length;
  const verVerified = session.verificationScenarios.filter((v) => v.humanVerdict === 'verified').length;

  const handleCopyPrompt = async () => {
    const prompt = buildLocalizedCursorPrompt(session, lang);
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      window.prompt(t.promptForCursor, prompt);
    }
  };

  return (
    <header className="top-header">
      <div className="header-row">
        <div className="header-title-wrap">
          <h1>{session.title}</h1>
          <div className="header-badges">
            <span className="badge badge-accent">{session.pbiId || session.id}</span>
            <span className="badge badge-neutral">
              {t.phaseLabel}: {t.phases[session.phase] || session.phase}
            </span>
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
            {pendingQuestions > 0 && (
              <span className="badge badge-amber">
                {t.waitingAgent}: {pendingQuestions}
              </span>
            )}
            {reviewActions > 0 && (
              <span className="badge badge-red">
                {t.reviewComments}: {reviewActions}
              </span>
            )}
          </div>
        </div>

        <div className="header-actions">
          <button
            className="btn btn-primary"
            onClick={handleCopyPrompt}
            title={t.copyPromptTitle}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? t.promptCopied : t.promptForCursor}
          </button>
          <button
            className="btn"
            onClick={onToggleLang}
            title="Switch UI language (EN / RU)"
          >
            <Globe size={14} />
            {lang.toUpperCase()}
          </button>
          <button className="btn" onClick={onToggleTheme} title={t.toggleTheme}>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </div>

      {session.agentActivity && (
        <div className="agent-banner">
          <span className="pulse-dot" />
          <strong>{t.agentWorking}</strong> {session.agentActivity}
        </div>
      )}

      <nav className="tab-bar">
        <button
          className={`tab-btn ${activeTab === 'onboarding' ? 'active' : ''}`}
          onClick={() => onTabChange('onboarding')}
        >
          <BookOpen size={15} />
          {t.tabOnboarding}
          <span className="tab-count">
            {session.walkthrough.filter((w) => w.humanUnderstood).length}/{session.walkthrough.length}
          </span>
        </button>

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
      </nav>
    </header>
  );
};
