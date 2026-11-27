import React, { useState } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import type { SessionPhase, SessionSummary } from '../types';
import type { Translations } from '../i18n';

interface SidebarProps {
  sessions: SessionSummary[];
  activeId: string | null;
  connected: boolean;
  dataDir: string;
  t: Translations;
  onSelect: (id: string) => void;
  onRefresh: () => void;
  onDelete: (id: string) => void;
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
  connected,
  dataDir,
  t,
  onSelect,
  onRefresh,
  onDelete,
}) => {
  const [query, setQuery] = useState('');

  const filtered = sessions.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      s.id.toLowerCase().includes(q) ||
      s.title.toLowerCase().includes(q) ||
      (s.pbiId || '').toLowerCase().includes(q)
    );
  });

  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div className="brand">
            <span
              className="brand-dot"
              style={{
                background: connected ? 'var(--green)' : 'var(--amber)',
                boxShadow: connected ? '0 0 8px var(--green)' : 'none',
              }}
              title={connected ? t.liveConnected : t.reconnecting}
            />
            DevBrief
          </div>
          <button className="btn btn-sm" onClick={onRefresh} title={t.refreshList}>
            <RefreshCw size={13} />
          </button>
        </div>
        <div className="brand-sub">MCP Workbench • Context → Review → Evidence</div>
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
              onClick={() => onSelect(s.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && onSelect(s.id)}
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
  );
};
