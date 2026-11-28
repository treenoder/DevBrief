import React, { useCallback, useEffect, useState } from 'react';
import { Globe, HelpCircle, Moon, Sun } from 'lucide-react';
import { api, type DevBriefConfig } from './api';
import { getTranslations, type Lang } from './i18n';
import type {
  DevBriefSession,
  ServiceCard,
  SessionSummary,
  WorkspaceGlossaryEntry,
} from './types';
import { Sidebar } from './components/Sidebar';
import { Header, type ActiveTab } from './components/Header';
import { OnboardingTab } from './components/OnboardingTab';
import { ReviewTab } from './components/ReviewTab';
import { VerificationTab } from './components/VerificationTab';
import { KnowledgeView } from './components/KnowledgeView';
import { AgentQueueDrawer } from './components/AgentQueueDrawer';
import { NotesDrawer } from './components/NotesDrawer';
import { GuideModal } from './components/GuideModal';
import { ToastBar, type ToastItem } from './components/ToastBar';

function readUrlParams(): { session?: string; tab?: ActiveTab } {
  const params = new URLSearchParams(window.location.search);
  const tab = params.get('tab');
  return {
    session: params.get('session') || undefined,
    tab:
      tab === 'onboarding' || tab === 'review' || tab === 'verification' ? tab : undefined,
  };
}

export const App: React.FC = () => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('devbrief-theme') as 'dark' | 'light') || 'dark';
  });
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem('devbrief-lang');
    return saved === 'ru' ? 'ru' : 'en';
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (window.innerWidth <= 980) return true;
    return localStorage.getItem('devbrief-sidebar-collapsed') === '1';
  });
  const [showTips, setShowTips] = useState<boolean>(() => {
    return localStorage.getItem('devbrief-hide-tips') !== '1';
  });
  const [appMode, setAppMode] = useState<'sessions' | 'knowledge'>('sessions');
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [services, setServices] = useState<ServiceCard[]>([]);
  const [workspaceGlossary, setWorkspaceGlossary] = useState<WorkspaceGlossaryEntry[]>([]);
  const [config, setConfig] = useState<DevBriefConfig>({});
  const [dataDir, setDataDir] = useState<string>('');
  const [activeId, setActiveId] = useState<string | null>(() => readUrlParams().session || null);
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => readUrlParams().tab || 'onboarding');
  const [session, setSession] = useState<DevBriefSession | null>(null);
  const [connected, setConnected] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const t = getTranslations(lang);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('devbrief-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    localStorage.setItem('devbrief-lang', lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem('devbrief-sidebar-collapsed', sidebarCollapsed ? '1' : '0');
  }, [sidebarCollapsed]);

  useEffect(() => {
    localStorage.setItem('devbrief-hide-tips', showTips ? '0' : '1');
  }, [showTips]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (
      message: string,
      tone: 'info' | 'success' | 'warning' = 'info',
      undo?: { label?: string; action: () => Promise<void> | void }
    ) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [
        ...prev.slice(-3),
        { id, message, tone, undoLabel: undo?.label, onUndo: undo?.action },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, undo ? 7000 : 3800);
    },
    []
  );

  const loadList = useCallback(async () => {
    try {
      const [data, cfg, svcRes, glossRes] = await Promise.all([
        api.listSessions(),
        api.getConfig(),
        api.listServices(),
        api.listWorkspaceGlossary(),
      ]);
      setSessions(data.sessions);
      setDataDir(data.dataDir);
      setConfig(cfg);
      setServices(svcRes.services);
      setWorkspaceGlossary(glossRes.glossary);
      setActiveId((prev) => {
        if (prev && data.sessions.some((s) => s.id === prev)) return prev;
        return data.sessions[0]?.id ?? null;
      });
    } catch {
      // ignore transient errors
    }
  }, []);

  const loadActiveSession = useCallback(async (id: string | null) => {
    if (!id) {
      setSession(null);
      return;
    }
    try {
      const full = await api.getSession(id);
      setSession(full);
    } catch {
      setSession(null);
    }
  }, []);

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    loadActiveSession(activeId);
    if (activeId) {
      const url = new URL(window.location.href);
      url.searchParams.set('session', activeId);
      url.searchParams.set('tab', activeTab);
      window.history.replaceState({}, '', url.toString());
    }
  }, [activeId, activeTab, loadActiveSession]);

  useEffect(() => {
    const es = new EventSource('/api/events');
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = () => {
      loadList();
      if (activeId) loadActiveSession(activeId);
    };
    return () => es.close();
  }, [activeId, loadList, loadActiveSession]);

  // Global keyboard shortcuts (1/2/3 tabs, Q queue, N notes, [ sidebar, ? guide, Esc close)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        setQueueOpen(false);
        setNotesOpen(false);
        setGuideOpen(false);
        if (window.innerWidth <= 980) setSidebarCollapsed(true);
        return;
      }
      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '1') {
        setAppMode('sessions');
        setActiveTab('onboarding');
      } else if (e.key === '2') {
        setAppMode('sessions');
        setActiveTab('review');
      } else if (e.key === '3') {
        setAppMode('sessions');
        setActiveTab('verification');
      } else if (e.key === 'q' || e.key === 'Q') setQueueOpen((v) => !v);
      else if (e.key === 'n' || e.key === 'N') setNotesOpen((v) => !v);
      else if (e.key === '[') setSidebarCollapsed((v) => !v);
      else if (e.key === '?') setGuideOpen((v) => !v);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleDelete = async (id: string) => {
    await api.deleteSession(id);
    if (activeId === id) {
      setActiveId(null);
      setSession(null);
    }
    loadList();
  };

  const handleSessionUpdate = (updated: DevBriefSession) => {
    setSession(updated);
    loadList();
  };

  const toggleLang = () => setLang((prev) => (prev === 'en' ? 'ru' : 'en'));
  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar
        sessions={sessions}
        activeId={activeId}
        appMode={appMode}
        servicesCount={services.length}
        connected={connected}
        dataDir={dataDir}
        collapsed={sidebarCollapsed}
        lang={lang}
        t={t}
        onSelect={(id) => setActiveId(id)}
        onModeChange={setAppMode}
        onRefresh={() => {
          loadList();
          if (activeId) loadActiveSession(activeId);
        }}
        onDelete={handleDelete}
        onCloseMobile={() => setSidebarCollapsed(true)}
      />

      <main className="main-area">
        {appMode === 'knowledge' ? (
          <KnowledgeView
            services={services}
            glossary={workspaceGlossary}
            lang={lang}
            theme={theme}
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
            onToggleLang={toggleLang}
            onToggleTheme={toggleTheme}
            onServicesChange={setServices}
            onGlossaryChange={setWorkspaceGlossary}
            onOpenSession={(sid) => {
              setActiveId(sid);
              setAppMode('sessions');
            }}
            onNotify={(msg, tone) => notify(msg, tone)}
          />
        ) : session ? (
          <>
            <Header
              session={session}
              config={config}
              activeTab={activeTab}
              theme={theme}
              lang={lang}
              t={t}
              sidebarCollapsed={sidebarCollapsed}
              onTabChange={setActiveTab}
              onToggleTheme={toggleTheme}
              onToggleLang={toggleLang}
              onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
              onOpenQueue={() => setQueueOpen(true)}
              onOpenNotes={() => setNotesOpen(true)}
              onOpenGuide={() => setGuideOpen(true)}
              onUpdateSession={handleSessionUpdate}
              onUpdateConfig={setConfig}
              onNotify={(msg, tone) => notify(msg, tone)}
            />
            <div className="content-scroll">
              {activeTab === 'onboarding' && (
                <OnboardingTab
                  session={session}
                  workspaceGlossary={workspaceGlossary}
                  theme={theme}
                  lang={lang}
                  t={t}
                  showTips={showTips}
                  onToggleTips={() => setShowTips((v) => !v)}
                  onUpdate={handleSessionUpdate}
                  onWorkspaceGlossaryChange={setWorkspaceGlossary}
                  onNotify={notify}
                />
              )}
              {activeTab === 'review' && (
                <ReviewTab
                  session={session}
                  lang={lang}
                  t={t}
                  showTips={showTips}
                  onToggleTips={() => setShowTips((v) => !v)}
                  onUpdate={handleSessionUpdate}
                  onNotify={(msg, tone) => notify(msg, tone)}
                />
              )}
              {activeTab === 'verification' && (
                <VerificationTab
                  session={session}
                  services={services}
                  lang={lang}
                  t={t}
                  showTips={showTips}
                  onToggleTips={() => setShowTips((v) => !v)}
                  onUpdate={handleSessionUpdate}
                  onNotify={(msg, tone) => notify(msg, tone)}
                />
              )}
            </div>

            <AgentQueueDrawer
              open={queueOpen}
              session={session}
              lang={lang}
              t={t}
              onClose={() => setQueueOpen(false)}
              onUpdate={handleSessionUpdate}
              onJumpTab={setActiveTab}
              onNotify={(msg, tone) => notify(msg, tone)}
            />

            <NotesDrawer
              open={notesOpen}
              session={session}
              lang={lang}
              onClose={() => setNotesOpen(false)}
              onUpdate={handleSessionUpdate}
              onNotify={(msg, tone) => notify(msg, tone)}
            />
          </>
        ) : (
          <div className="content-scroll">
            <div className="content-container">
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button className="btn btn-sm" onClick={() => setGuideOpen(true)}>
                  <HelpCircle size={13} /> {t.guideBtn}
                </button>
                <button className="btn btn-sm" onClick={toggleLang}>
                  <Globe size={13} /> {lang.toUpperCase()}
                </button>
                <button className="btn btn-sm" onClick={toggleTheme} title={t.toggleTheme}>
                  {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
                </button>
              </div>
              <div className="empty-state card" style={{ marginTop: 24 }}>
                <h2 style={{ marginTop: 0 }}>{t.welcomeTitle}</h2>
                <p style={{ maxWidth: 580, margin: '8px auto 18px' }}>{t.welcomeDesc}</p>
                <div style={{ textAlign: 'left', maxWidth: 540, margin: '0 auto' }}>
                  <pre className="code-pre">{t.welcomeSnippet}</pre>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <GuideModal open={guideOpen} t={t} onClose={() => setGuideOpen(false)} />
      <ToastBar toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
