import React, { useCallback, useEffect, useState } from 'react';
import { Globe, Moon, Sun } from 'lucide-react';
import { api } from './api';
import { getTranslations, type Lang } from './i18n';
import type { DevBriefSession, SessionSummary } from './types';
import { Sidebar } from './components/Sidebar';
import { Header, type ActiveTab } from './components/Header';
import { OnboardingTab } from './components/OnboardingTab';
import { ReviewTab } from './components/ReviewTab';
import { VerificationTab } from './components/VerificationTab';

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
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [dataDir, setDataDir] = useState<string>('');
  const [activeId, setActiveId] = useState<string | null>(() => readUrlParams().session || null);
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => readUrlParams().tab || 'onboarding');
  const [session, setSession] = useState<DevBriefSession | null>(null);
  const [connected, setConnected] = useState(false);

  const t = getTranslations(lang);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('devbrief-theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    localStorage.setItem('devbrief-lang', lang);
  }, [lang]);

  const loadList = useCallback(async () => {
    try {
      const data = await api.listSessions();
      setSessions(data.sessions);
      setDataDir(data.dataDir);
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
    <div className="app-shell">
      <Sidebar
        sessions={sessions}
        activeId={activeId}
        connected={connected}
        dataDir={dataDir}
        t={t}
        onSelect={(id) => setActiveId(id)}
        onRefresh={() => {
          loadList();
          if (activeId) loadActiveSession(activeId);
        }}
        onDelete={handleDelete}
      />

      <main className="main-area">
        {session ? (
          <>
            <Header
              session={session}
              activeTab={activeTab}
              theme={theme}
              lang={lang}
              t={t}
              onTabChange={setActiveTab}
              onToggleTheme={toggleTheme}
              onToggleLang={toggleLang}
            />
            <div className="content-scroll">
              {activeTab === 'onboarding' && (
                <OnboardingTab
                  session={session}
                  theme={theme}
                  t={t}
                  onUpdate={handleSessionUpdate}
                />
              )}
              {activeTab === 'review' && (
                <ReviewTab session={session} t={t} onUpdate={handleSessionUpdate} />
              )}
              {activeTab === 'verification' && (
                <VerificationTab session={session} t={t} onUpdate={handleSessionUpdate} />
              )}
            </div>
          </>
        ) : (
          <div className="content-scroll">
            <div className="content-container">
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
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
    </div>
  );
};
