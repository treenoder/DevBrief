import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookMarked,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Globe,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Server,
  Sun,
  Terminal,
  Trash2,
} from 'lucide-react';
import type { HealthCheckResult, ServiceCard, WorkspaceGlossaryEntry } from '../types';
import type { Lang } from '../i18n';
import { api } from '../api';
import { Tooltip } from './Tooltip';

interface KnowledgeViewProps {
  services: ServiceCard[];
  glossary: WorkspaceGlossaryEntry[];
  lang: Lang;
  theme: 'dark' | 'light';
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onServicesChange: (services: ServiceCard[]) => void;
  onGlossaryChange: (glossary: WorkspaceGlossaryEntry[]) => void;
  onOpenSession: (sessionId: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
}

export const KnowledgeView: React.FC<KnowledgeViewProps> = ({
  services,
  glossary,
  lang,
  theme,
  sidebarCollapsed,
  onToggleSidebar,
  onToggleLang,
  onToggleTheme,
  onServicesChange,
  onGlossaryChange,
  onOpenSession,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'services' | 'glossary'>('services');
  const [search, setSearch] = useState('');
  const [glossaryFilter, setGlossaryFilter] = useState<'all' | 'learning' | 'known'>('all');
  const [healthMap, setHealthMap] = useState<Record<string, HealthCheckResult>>({});
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [copiedCmdId, setCopiedCmdId] = useState<string | null>(null);
  const [showAddSvc, setShowAddSvc] = useState(false);
  const [newSvcName, setNewSvcName] = useState('');
  const [newSvcRepo, setNewSvcRepo] = useState('');
  const [newSvcStacks, setNewSvcStacks] = useState('');
  const [newSvcPurpose, setNewSvcPurpose] = useState('');
  const [newSvcRun, setNewSvcRun] = useState('');
  const [newSvcHealth, setNewSvcHealth] = useState('');
  const [gotchaDrafts, setGotchaDrafts] = useState<Record<string, string>>({});

  const isRu = lang === 'ru';

  const handleCheckAllHealth = async () => {
    const targets = services
      .filter((s) => Boolean(s.healthUrl?.trim()))
      .map((s) => ({ id: s.id, name: s.name, url: s.healthUrl! }));
    if (targets.length === 0) {
      onNotify(
        isRu ? 'Ни у одного сервиса не задан локальный health URL.' : 'No services have a local health URL configured.',
        'warning'
      );
      return;
    }
    setCheckingHealth(true);
    try {
      const res = await api.checkLocalHealth(targets);
      const next: Record<string, HealthCheckResult> = {};
      for (const r of res.results) next[r.id] = r;
      setHealthMap(next);
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleAddService = async () => {
    if (!newSvcName.trim()) return;
    const res = await api.upsertService({
      name: newSvcName.trim(),
      repoPath: newSvcRepo.trim() || `repos/${newSvcName.trim()}`,
      stacks: newSvcStacks
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      purpose: newSvcPurpose.trim() || 'Service passport',
      keyFlows: [],
      databasesAndTables: [],
      dependsOn: [],
      usedBy: [],
      gotchas: [],
      localRunCommand: newSvcRun.trim() || undefined,
      healthUrl: newSvcHealth.trim() || undefined,
    });
    onServicesChange(res.services);
    setNewSvcName('');
    setNewSvcRepo('');
    setNewSvcStacks('');
    setNewSvcPurpose('');
    setNewSvcRun('');
    setNewSvcHealth('');
    setShowAddSvc(false);
    onNotify(isRu ? 'Паспорт сервиса сохранён.' : 'Service card saved.', 'success');
  };

  const handleAddGotcha = async (svc: ServiceCard) => {
    const text = (gotchaDrafts[svc.id] || '').trim();
    if (!text) return;
    const res = await api.upsertService({
      id: svc.id,
      name: svc.name,
      repoPath: svc.repoPath,
      stacks: svc.stacks,
      purpose: svc.purpose,
      keyFlows: svc.keyFlows,
      databasesAndTables: svc.databasesAndTables,
      dependsOn: svc.dependsOn,
      usedBy: svc.usedBy,
      gotchas: [...svc.gotchas, text],
      localRunCommand: svc.localRunCommand,
      healthUrl: svc.healthUrl,
      ownerTeam: svc.ownerTeam,
    });
    onServicesChange(res.services);
    setGotchaDrafts((prev) => ({ ...prev, [svc.id]: '' }));
    onNotify(isRu ? 'Грабли добавлены в паспорт сервиса.' : 'Gotcha added to service card.', 'success');
  };

  const handleCopyCmd = async (id: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmdId(id);
      setTimeout(() => setCopiedCmdId(null), 1600);
    } catch {
      // ignore
    }
  };

  const q = search.trim().toLowerCase();
  const filteredServices = services.filter((s) => {
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.repoPath.toLowerCase().includes(q) ||
      s.purpose.toLowerCase().includes(q) ||
      s.stacks.some((st) => st.toLowerCase().includes(q)) ||
      s.gotchas.some((g) => g.toLowerCase().includes(q))
    );
  });

  const filteredGlossary = glossary.filter((g) => {
    if (glossaryFilter === 'known' && !g.knownByHuman) return false;
    if (glossaryFilter === 'learning' && g.knownByHuman) return false;
    if (!q) return true;
    return (
      g.term.toLowerCase().includes(q) ||
      g.shortDef.toLowerCase().includes(q) ||
      g.beginnerExplanation.toLowerCase().includes(q)
    );
  });

  const knownCount = glossary.filter((g) => g.knownByHuman).length;

  return (
    <>
      <header className="top-header">
        <div className="header-row">
          <div className="header-title-wrap">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <button className="btn btn-sm" onClick={onToggleSidebar} aria-label="Toggle sidebar">
                {sidebarCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
              </button>
              <h1>
                {isRu ? 'База знаний монорепы (Сервисы и Глоссарий)' : 'Workspace Knowledge Base (Services & Glossary)'}
              </h1>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 4 }}>
              {isRu
                ? 'Постоянная память между задачами: агент читает паспорта сервисов и известные тебе термины через devbrief_get_workspace_knowledge.'
                : 'Persistent memory across tasks: agents read these Service Cards and your known terms via devbrief_get_workspace_knowledge.'}
            </div>
          </div>

          <div className="header-actions">
            {subTab === 'services' && (
              <>
                <Tooltip
                  title={isRu ? 'Проверить локальные сервисы' : 'Check Local Services'}
                  description={
                    isRu
                      ? 'Пингует все локальные loopback health-URL (localhost/127.0.0.1) и показывает, какие сервисы сейчас реально подняты.'
                      : 'Pings all configured local loopback health URLs (localhost/127.0.0.1) to show which services are currently up.'
                  }
                >
                  <button
                    className="btn btn-primary"
                    disabled={checkingHealth}
                    onClick={handleCheckAllHealth}
                  >
                    <Activity size={14} />
                    {checkingHealth
                      ? isRu
                        ? 'Проверяю...'
                        : 'Checking...'
                      : isRu
                        ? 'Check Local Services'
                        : 'Check Local Services'}
                  </button>
                </Tooltip>
                <button className="btn" onClick={() => setShowAddSvc((v) => !v)}>
                  <Plus size={14} /> {isRu ? 'Добавить сервис' : 'Add Service'}
                </button>
              </>
            )}
            <button className="btn" onClick={onToggleLang}>
              <Globe size={14} /> {lang.toUpperCase()}
            </button>
            <button className="btn" onClick={onToggleTheme}>
              {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </div>

        <nav className="tab-bar">
          <button
            className={`tab-btn ${subTab === 'services' ? 'active' : ''}`}
            onClick={() => setSubTab('services')}
          >
            <Server size={15} />
            {isRu ? 'Паспорта сервисов' : 'Living Service Cards'}
            <span className="tab-count">{services.length}</span>
          </button>
          <button
            className={`tab-btn ${subTab === 'glossary' ? 'active' : ''}`}
            onClick={() => setSubTab('glossary')}
          >
            <BookMarked size={15} />
            {isRu ? 'Сквозной глоссарий' : 'Workspace Glossary'}
            <span className="tab-count">
              {knownCount}/{glossary.length} {isRu ? 'знаю' : 'known'}
            </span>
          </button>
        </nav>
      </header>

      <div className="content-scroll">
        <div className="content-container">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              className="input"
              style={{ maxWidth: 360 }}
              placeholder={
                subTab === 'services'
                  ? isRu
                    ? 'Поиск по сервисам, стеку, граблям...'
                    : 'Search services, stack, gotchas...'
                  : isRu
                    ? 'Поиск по терминам...'
                    : 'Search terms...'
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {subTab === 'glossary' && (
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  className={`btn btn-sm ${glossaryFilter === 'all' ? 'btn-primary' : ''}`}
                  onClick={() => setGlossaryFilter('all')}
                >
                  {isRu ? `Все (${glossary.length})` : `All (${glossary.length})`}
                </button>
                <button
                  className={`btn btn-sm ${glossaryFilter === 'learning' ? 'btn-primary' : ''}`}
                  onClick={() => setGlossaryFilter('learning')}
                >
                  {isRu
                    ? `Ещё изучаю (${glossary.length - knownCount})`
                    : `Still learning (${glossary.length - knownCount})`}
                </button>
                <button
                  className={`btn btn-sm ${glossaryFilter === 'known' ? 'btn-primary' : ''}`}
                  onClick={() => setGlossaryFilter('known')}
                >
                  {isRu ? `Уже знаю ✓ (${knownCount})` : `Known ✓ (${knownCount})`}
                </button>
              </div>
            )}
          </div>

          {/* SERVICES VIEW */}
          {subTab === 'services' && (
            <>
              {showAddSvc && (
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 15 }}>
                    {isRu ? 'Новый паспорт сервиса' : 'New Service Card'}
                  </h3>
                  <div className="grid-2">
                    <input
                      className="input"
                      placeholder={isRu ? 'Название (напр. orders-api)' : 'Service name (e.g. orders-api)'}
                      value={newSvcName}
                      onChange={(e) => setNewSvcName(e.target.value)}
                    />
                    <input
                      className="input"
                      placeholder="Repo/module path (e.g. services/orders-api)"
                      value={newSvcRepo}
                      onChange={(e) => setNewSvcRepo(e.target.value)}
                    />
                  </div>
                  <div className="grid-2">
                    <input
                      className="input"
                      placeholder="Stacks (comma-separated, e.g. TypeScript, Go, Postgres)"
                      value={newSvcStacks}
                      onChange={(e) => setNewSvcStacks(e.target.value)}
                    />
                    <input
                      className="input"
                      placeholder="Local health URL (e.g. http://127.0.0.1:5050/health)"
                      value={newSvcHealth}
                      onChange={(e) => setNewSvcHealth(e.target.value)}
                    />
                  </div>
                  <input
                    className="input"
                    placeholder={isRu ? 'За что отвечает сервис (1-2 предложения)' : 'Purpose (1-2 sentences)'}
                    value={newSvcPurpose}
                    onChange={(e) => setNewSvcPurpose(e.target.value)}
                  />
                  <input
                    className="input"
                    placeholder={isRu ? 'Команда локального запуска (опционально)' : 'Local run command (optional)'}
                    value={newSvcRun}
                    onChange={(e) => setNewSvcRun(e.target.value)}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                    <button className="btn btn-sm" onClick={() => setShowAddSvc(false)}>
                      {isRu ? 'Отмена' : 'Cancel'}
                    </button>
                    <button
                      className="btn btn-sm btn-primary"
                      disabled={!newSvcName.trim()}
                      onClick={handleAddService}
                    >
                      {isRu ? 'Сохранить' : 'Save'}
                    </button>
                  </div>
                </div>
              )}

              {filteredServices.length === 0 ? (
                <div className="empty-state card">
                  <Server size={28} color="var(--accent)" />
                  <h3>{isRu ? 'Паспортов сервисов пока нет' : 'No Service Cards yet'}</h3>
                  <p>
                    {isRu
                      ? 'Попроси Cursor заполнить паспорта сервисов через devbrief_upsert_service_card или добавь вручную.'
                      : 'Ask Cursor to populate Service Cards via devbrief_upsert_service_card, or add one manually.'}
                  </p>
                </div>
              ) : (
                filteredServices.map((svc) => {
                  const health = healthMap[svc.id];
                  return (
                    <article key={svc.id} className="card">
                      <div className="card-header" style={{ alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: 16.5 }}>{svc.name}</strong>
                            <code className="badge badge-neutral">{svc.repoPath}</code>
                            {svc.ownerTeam && <span className="badge badge-accent">{svc.ownerTeam}</span>}
                            {health && (
                              <span className={`badge ${health.ok ? 'badge-green' : 'badge-red'}`}>
                                {health.ok
                                  ? `UP • ${health.statusCode} • ${health.latencyMs}ms`
                                  : `DOWN • ${health.statusCode || health.error || 'unreachable'}`}
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                            {svc.stacks.map((st) => (
                              <span key={st} className="badge badge-purple">
                                {st}
                              </span>
                            ))}
                          </div>
                        </div>

                        <button
                          className="btn btn-sm btn-danger"
                          onClick={async () => {
                            if (!window.confirm(`Delete service card "${svc.name}"?`)) return;
                            const res = await api.deleteService(svc.id);
                            onServicesChange(res.services);
                          }}
                          aria-label="Delete service card"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>

                      <p style={{ margin: '0 0 12px', fontSize: 14 }}>{svc.purpose}</p>

                      <div className="grid-2">
                        {svc.keyFlows.length > 0 && (
                          <div className="callout" style={{ marginTop: 0 }}>
                            <div style={{ fontSize: 11, fontWeight: 650, color: 'var(--text-muted)' }}>
                              {isRu ? 'ГЛАВНЫЕ ПОТОКИ' : 'KEY FLOWS'}
                            </div>
                            <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13 }}>
                              {svc.keyFlows.map((f, i) => (
                                <li key={i}>{f}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {svc.databasesAndTables.length > 0 && (
                          <div className="callout" style={{ marginTop: 0, borderLeftColor: 'var(--cyan)' }}>
                            <div style={{ fontSize: 11, fontWeight: 650, color: 'var(--cyan)', display: 'flex', alignItems: 'center', gap: 5 }}>
                              <Database size={12} /> {isRu ? 'БАЗЫ И ТАБЛИЦЫ' : 'DATABASES & TABLES'}
                            </div>
                            <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 13 }}>
                              {svc.databasesAndTables.map((d, i) => (
                                <li key={i}>{d}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {(svc.dependsOn.length > 0 || svc.usedBy.length > 0) && (
                        <div className="grid-2" style={{ marginTop: 10 }}>
                          <div style={{ fontSize: 12.5 }}>
                            <strong style={{ color: 'var(--text-muted)' }}>
                              {isRu ? 'Зависит от: ' : 'Depends on: '}
                            </strong>
                            {svc.dependsOn.join(', ') || '—'}
                          </div>
                          <div style={{ fontSize: 12.5 }}>
                            <strong style={{ color: 'var(--text-muted)' }}>
                              {isRu ? 'Используется в: ' : 'Used by: '}
                            </strong>
                            {svc.usedBy.join(', ') || '—'}
                          </div>
                        </div>
                      )}

                      {/* Gotchas (Tribal Knowledge) */}
                      <div className="callout callout-amber" style={{ marginTop: 12 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 650, color: 'var(--amber)', display: 'flex', alignItems: 'center', gap: 5 }}>
                          <AlertTriangle size={12} /> {isRu ? 'ИЗВЕСТНЫЕ ГРАБЛИ (GOTCHAS)' : 'KNOWN GOTCHAS & TRAPS'}
                        </div>
                        {svc.gotchas.length > 0 && (
                          <ul style={{ margin: '6px 0 8px', paddingLeft: 18, fontSize: 13 }}>
                            {svc.gotchas.map((g, i) => (
                              <li key={i}>{g}</li>
                            ))}
                          </ul>
                        )}
                        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                          <input
                            className="input"
                            placeholder={isRu ? 'Дописать грабли / нюанс...' : 'Record a gotcha / trap for future tasks...'}
                            value={gotchaDrafts[svc.id] || ''}
                            onChange={(e) =>
                              setGotchaDrafts((prev) => ({ ...prev, [svc.id]: e.target.value }))
                            }
                            onKeyDown={(e) => e.key === 'Enter' && handleAddGotcha(svc)}
                          />
                          <button
                            className="btn btn-sm"
                            disabled={!(gotchaDrafts[svc.id] || '').trim()}
                            onClick={() => handleAddGotcha(svc)}
                          >
                            <Plus size={12} /> {isRu ? 'Добавить' : 'Add'}
                          </button>
                        </div>
                      </div>

                      {/* Local Run Command & Recent PBIs */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
                        {svc.localRunCommand && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <Terminal size={13} color="var(--green)" />
                            <code style={{ fontSize: 12, background: 'var(--bg-subtle)', padding: '3px 8px', borderRadius: 5 }}>
                              {svc.localRunCommand}
                            </code>
                            <button
                              className="btn btn-sm"
                              onClick={() => handleCopyCmd(svc.id, svc.localRunCommand!)}
                            >
                              {copiedCmdId === svc.id ? <Check size={11} /> : <Copy size={11} />}
                            </button>
                          </div>
                        )}

                        {svc.recentSessionIds.length > 0 && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              {isRu ? 'Недавние задачи:' : 'Recent tasks:'}
                            </span>
                            {svc.recentSessionIds.map((sid) => (
                              <button
                                key={sid}
                                className="btn btn-sm"
                                onClick={() => onOpenSession(sid)}
                              >
                                {sid} →
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </>
          )}

          {/* WORKSPACE GLOSSARY VIEW */}
          {subTab === 'glossary' && (
            <>
              {filteredGlossary.length === 0 ? (
                <div className="empty-state card">
                  <BookMarked size={28} color="var(--cyan)" />
                  <h3>{isRu ? 'Терминов не найдено' : 'No matching glossary terms'}</h3>
                </div>
              ) : (
                <div className="grid-2">
                  {filteredGlossary.map((g) => (
                    <div
                      key={g.term}
                      className="card"
                      style={{
                        opacity: g.knownByHuman ? 0.78 : 1,
                        borderColor: g.knownByHuman ? 'var(--green)' : 'var(--border)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong style={{ color: 'var(--cyan)', fontSize: 15 }}>{g.term}</strong>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <Tooltip
                            title={isRu ? 'Отметить термин освоенным' : 'Mark term as known'}
                            description={
                              isRu
                                ? 'Агент видит этот флаг через MCP и перестаёт заново объяснять тебе этот термин в будущих задачах.'
                                : 'Agents read this via MCP and skip re-explaining terms you already know in future tasks.'
                            }
                          >
                            <button
                              className={`btn btn-sm ${g.knownByHuman ? 'btn-success' : ''}`}
                              onClick={async () => {
                                const res = await api.toggleGlossaryKnown({
                                  term: g.term,
                                  known: !g.knownByHuman,
                                });
                                onGlossaryChange(res.glossary);
                              }}
                            >
                              <CheckCircle2 size={12} />
                              {g.knownByHuman
                                ? isRu
                                  ? 'Знаю ✓'
                                  : 'Known ✓'
                                : isRu
                                  ? 'Отметить «Знаю»'
                                  : 'I know this'}
                            </button>
                          </Tooltip>
                          <button
                            className="btn btn-sm"
                            onClick={async () => {
                              const res = await api.deleteWorkspaceGlossary(g.term);
                              onGlossaryChange(res.glossary);
                            }}
                            aria-label="Delete term"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                      <p style={{ margin: '8px 0 4px', fontSize: 13 }}>{g.beginnerExplanation || g.shortDef}</p>
                      {g.analogy && (
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                          <strong>{isRu ? 'Аналогия:' : 'Analogy:'}</strong> {g.analogy}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
};
