import React, { useState } from 'react';
import { FolderKanban, RefreshCw, Server, Trash2, X } from 'lucide-react';
import type { SessionPhase, SessionSummary } from '../types';
import type { Lang, Translations } from '../i18n';
import { Tooltip } from './Tooltip';

interface SidebarProps {
  sessions: SessionSummary[];
  activeId: string | null;
  appMode: 'sessions' | 'knowledge';
  servicesCount: number;
  connected: boolean;
  dataDir: string;
  collapsed: boolean;
  lang: Lang;
  t: Translations;
  onSelect: (id: string) => void;
  onModeChange: (mode: 'sessions' | 'knowledge') => void;
  onRefresh: () => void;
  onDelete: (id: string) => void;
  onCloseMobile: () => void;
}

const PHASE_CLS: Record<SessionPhase, string> = {
  onboarding: 'badge-accent',
  spec_approved: 'badge-cyan',
  implementing: 'badge-purple',
  review: 'badge-amber',
  verification: 'badge-cyan',
  done: 'badge-green',
};

export const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  activeId,
  appMode,
  servicesCount,
  connected,
  dataDir,
  collapsed,
  lang,
  t,
  onSelect,
  onModeChange,
  onRefresh,
  onDelete,
  onCloseMobile,
}) => {
  const [query, setQuery] = useState('');

  if (collapsed) return null;

  const filtered = sessions.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      s.id.toLowerCase().includes(q) ||
      s.title.toLowerCase().includes(q) ||
      (s.pbiId || '').toLowerCase().includes(q)
    );
  });

  const handleSelectItem = (id: string) => {
    onModeChange('sessions');
    onSelect(id);
    if (window.innerWidth <= 980) onCloseMobile();
  };

  const handleOpenKnowledge = () => {
    onModeChange('knowledge');
    if (window.innerWidth <= 980) onCloseMobile();
  };

  return (
    <>
      <div className="sidebar-backdrop" onClick={onCloseMobile} />
      <aside className="sidebar">
        <div className="sidebar-top">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <Tooltip
              title="DevBrief Live Connection"
              description={connected ? t.liveConnected : t.reconnecting}
            >
              <div className="brand">
                <span
                  className="brand-dot"
                  style={{
                    background: connected ? 'var(--green)' : 'var(--amber)',
                    boxShadow: connected ? '0 0 8px var(--green)' : 'none',
                  }}
                />
                DevBrief
              </div>
            </Tooltip>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <Tooltip description={t.refreshList}>
                <button className="btn btn-sm" onClick={onRefresh} aria-label={t.refreshList}>
                  <RefreshCw size={13} />
                </button>
              </Tooltip>
              <button
                className="btn btn-sm sidebar-mobile-close"
                onClick={onCloseMobile}
                aria-label={t.close}
              >
                <X size={13} />
              </button>
            </div>
          </div>
          <div className="brand-sub">MCP Workbench • Context → Review → Evidence</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 10 }}>
            <button
              className={`btn btn-sm ${appMode === 'sessions' ? 'btn-primary' : ''}`}
              style={{ justifyContent: 'center' }}
              onClick={() => onModeChange('sessions')}
            >
              <FolderKanban size={12} /> {lang === 'ru' ? 'Задачи' : 'Tasks'} ({sessions.length})
            </button>
            <button
              className={`btn btn-sm ${appMode === 'knowledge' ? 'btn-primary' : ''}`}
              style={{ justifyContent: 'center' }}
              onClick={handleOpenKnowledge}
            >
              <Server size={12} /> {lang === 'ru' ? 'Сервисы' : 'Services'} ({servicesCount})
            </button>
          </div>
          <input
            className="sidebar-search"
            placeholder={t.searchPlaceholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="sidebar-list">
          {filtered.length === 0 ? (
            <div style={{ padding: 16, color: 'var(--text-muted)', fontSize: 12.5 }}>
              {t.noSessionsHint}
            </div>
          ) : (
            filtered.map((s) => (
              <div
                key={s.id}
                className={`session-item ${s.id === activeId ? 'active' : ''}`}
                onClick={() => handleSelectItem(s.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && handleSelectItem(s.id)}
              >
                <div className="session-item-top">
                  <span className="session-id">{s.pbiId || s.id}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span
                      className={`badge ${PHASE_CLS[s.phase] || 'badge-accent'}`}
                      style={{ fontSize: 10.5, padding: '1px 6px' }}
                    >
                      {t.phases[s.phase] || s.phase}
                    </span>
                    <button
                      className="btn btn-sm"
                      style={{ padding: '2px 4px', border: 'none', background: 'transparent' }}
                      title={t.deleteSession}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (window.confirm(t.deleteConfirm(s.id))) onDelete(s.id);
                      }}
                    >
                      <Trash2 size={12} color="var(--text-dim)" />
                    </button>
                  </div>
                </div>
                <div className="session-title">{s.title}</div>
                <div className="session-meta">
                  {s.counts.walkthroughTotal > 0 && (
                    <span>
                      {t.stepsShort}: {s.counts.walkthroughUnderstood}/{s.counts.walkthroughTotal}
                    </span>
                  )}
                  {s.counts.pendingFeedback > 0 && (
                    <span style={{ color: 'var(--amber)' }}>
                      {t.questionsShort}: {s.counts.pendingFeedback}
                    </span>
                  )}
                  {s.counts.reviewPending > 0 && (
                    <span style={{ color: 'var(--accent)' }}>
                      {t.reviewShort}: {s.counts.reviewPending}
                    </span>
                  )}
                  {s.counts.verificationTotal > 0 && (
                    <span style={{ color: 'var(--green)' }}>
                      {t.testsShort}: {s.counts.verificationPassed}/{s.counts.verificationTotal}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="sidebar-footer">
          <div style={{ opacity: 0.85, wordBreak: 'break-all' }}>
            Store: {dataDir || '~/.devbrief/data'}
          </div>
        </div>
      </aside>
    </>
  );
};
