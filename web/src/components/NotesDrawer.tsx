import React, { useEffect, useState } from 'react';
import { Bot, Clock, Save, StickyNote, User, X } from 'lucide-react';
import type { DevBriefSession } from '../types';
import type { Lang } from '../i18n';
import { api } from '../api';

interface NotesDrawerProps {
  open: boolean;
  session: DevBriefSession;
  lang: Lang;
  onClose: () => void;
  onUpdate: (session: DevBriefSession) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const NotesDrawer: React.FC<NotesDrawerProps> = ({
  open,
  session,
  lang,
  onClose,
  onUpdate,
  onNotify,
}) => {
  const [notes, setNotes] = useState(session.humanNotes || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setNotes(session.humanNotes || '');
  }, [session.id, session.humanNotes]);

  if (!open) return null;

  const isRu = lang === 'ru';
  const isDirty = notes !== (session.humanNotes || '');

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await api.saveHumanNotes(session.id, notes);
      onUpdate(updated);
      onNotify(isRu ? 'Заметки сохранены.' : 'Scratchpad notes saved.', 'success');
    } finally {
      setSaving(false);
    }
  };

  const timeline = session.activityLog || [];

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="drawer-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <StickyNote size={18} color="var(--purple)" />
              <h2 style={{ margin: 0, fontSize: 16 }}>
                {isRu ? 'Заметки и таймлайн («Где я остановился?»)' : 'Scratchpad & Timeline ("Where did I leave off?")'}
              </h2>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              {isRu
                ? 'Личный блокнот по задаче + история последних событий, чтобы быстро вернуться в контекст.'
                : 'Personal notes for this task + recent activity log for instant context switching.'}
            </div>
          </div>
          <button className="btn btn-sm" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <div className="drawer-body">
          {/* Personal Scratchpad */}
          <div className="queue-box">
            <div className="queue-section-title" style={{ marginBottom: 8 }}>
              {isRu ? 'Личные заметки (сохраняются в сессии и HTML-отчёте)' : 'Personal Scratchpad (saved with session & HTML export)'}
            </div>
            <textarea
              className="textarea"
              style={{ minHeight: 140 }}
              placeholder={
                isRu
                  ? 'Запиши мысли перед созвоном, открытые риски, на каком шаге остановился...'
                  : 'Jot down reminders before a standup, blockers, or where you paused...'
              }
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
              <button
                className="btn btn-sm btn-primary"
                disabled={saving || !isDirty}
                onClick={handleSave}
              >
                <Save size={12} /> {saving ? '...' : isRu ? 'Сохранить заметки' : 'Save notes'}
              </button>
            </div>
          </div>

          {/* Activity Timeline */}
          <div className="queue-section">
            <div className="queue-section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Clock size={12} /> {isRu ? `Таймлайн задачи (${timeline.length})` : `Activity Timeline (${timeline.length})`}
            </div>
            {timeline.length === 0 ? (
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                {isRu ? 'Событий пока нет.' : 'No recorded milestones yet.'}
              </div>
            ) : (
              timeline.map((ev, idx) => (
                <div key={idx} className="queue-item" style={{ padding: '8px 10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className={`badge ${ev.actor === 'agent' ? 'badge-accent' : 'badge-purple'}`}>
                      {ev.actor === 'agent' ? <Bot size={11} /> : <User size={11} />}
                      {ev.actor === 'agent' ? 'Cursor' : isRu ? 'Ты' : 'You'}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-dim)' }}>{formatTime(ev.ts)}</span>
                  </div>
                  <div style={{ fontSize: 12.8, marginTop: 5 }}>{ev.summary}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
