import React, { useState } from 'react';
import {
  Activity,
  Check,
  CheckCircle2,
  Copy,
  Database,
  FileText,
  Image as ImageIcon,
  Info,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type {
  DevBriefSession,
  EvidenceItem,
  HealthCheckResult,
  ServiceCard,
  VerificationKind,
  VerificationScenario,
} from '../types';
import type { Lang, Translations } from '../i18n';
import { api, assetUrl, buildCursorUri } from '../api';
import { Tooltip } from './Tooltip';

interface VerificationTabProps {
  session: DevBriefSession;
  services: ServiceCard[];
  lang: Lang;
  t: Translations;
  showTips: boolean;
  onToggleTips: () => void;
  onUpdate: (session: DevBriefSession) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning') => void;
}

const KIND_CLS: Record<VerificationKind, string> = {
  feature: 'badge-accent',
  regression: 'badge-amber',
  edge_case: 'badge-purple',
  db_check: 'badge-cyan',
};

const STATUS_BADGE: Record<string, string> = {
  passed: 'badge-green',
  failed: 'badge-red',
  blocked: 'badge-amber',
  pending: 'badge-neutral',
};

export const VerificationTab: React.FC<VerificationTabProps> = ({
  session,
  services,
  lang,
  t,
  showTips,
  onToggleTips,
  onUpdate,
  onNotify,
}) => {
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [healthMap, setHealthMap] = useState<Record<string, HealthCheckResult>>({});
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [copiedRunId, setCopiedRunId] = useState<string | null>(null);

  const isRu = lang === 'ru';
  const healthServices = services.filter((s) => Boolean(s.healthUrl?.trim()));

  const handleCheckLocalServices = async () => {
    if (healthServices.length === 0) return;
    setCheckingHealth(true);
    try {
      const res = await api.checkLocalHealth(
        healthServices.map((s) => ({ id: s.id, name: s.name, url: s.healthUrl! }))
      );
      const next: Record<string, HealthCheckResult> = {};
      for (const r of res.results) next[r.id] = r;
      setHealthMap(next);
    } finally {
      setCheckingHealth(false);
    }
  };

  const passedCount = session.verificationScenarios.filter((v) => v.status === 'passed').length;
  const verifiedCount = session.verificationScenarios.filter(
    (v) => v.humanVerdict === 'verified'
  ).length;

  const handleToggleVerdict = async (
    sc: VerificationScenario,
    verdict: 'verified' | 'recheck'
  ) => {
    const next = sc.humanVerdict === verdict ? 'pending' : verdict;
    const comment = next === 'pending' ? '' : (comments[sc.id] ?? sc.humanComment ?? '');
    onUpdate(await api.setVerificationVerdict(session.id, sc.id, next, comment));
    onNotify(next === 'pending' ? t.toastVerdictReset : t.toastVerdictSaved, 'info');
  };

  const handleToggleDocStatus = async (
    id: string,
    current: 'proposed' | 'approved' | 'skipped' | 'applied',
    target: 'approved' | 'skipped'
  ) => {
    const next = current === target ? 'proposed' : target;
    onUpdate(await api.setDocUpdateStatus(session.id, id, next));
  };

  const renderEvidence = (ev: EvidenceItem) => {
    return (
      <div
        key={ev.id}
        style={{
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-sm)',
          padding: 12,
          background: 'var(--bg-elevated)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          {ev.kind === 'screenshot' || ev.kind === 'before_after' ? (
            <ImageIcon size={14} color="var(--accent)" />
          ) : ev.kind === 'db_query' ? (
            <Database size={14} color="var(--cyan)" />
          ) : (
            <Terminal size={14} color="var(--green)" />
          )}
          <strong style={{ fontSize: 13.5 }}>{ev.title}</strong>
          <span className="badge badge-neutral" style={{ marginLeft: 'auto' }}>
            {ev.kind}
          </span>
        </div>

        {ev.description && (
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 8 }}>
            {ev.description}
          </div>
        )}

        {ev.kind === 'before_after' && ev.beforeAssetFile && ev.assetFile && (
          <div className="grid-2">
            <div>
              <div className="badge badge-neutral" style={{ marginBottom: 6 }}>
                {t.beforeShort}
              </div>
              <img
                className="evidence-img"
                src={assetUrl(session.id, ev.beforeAssetFile)}
                alt={`${ev.title} — ${t.beforeShort}`}
                onClick={() => setLightboxUrl(assetUrl(session.id, ev.beforeAssetFile!))}
              />
            </div>
            <div>
              <div className="badge badge-green" style={{ marginBottom: 6 }}>
                {t.afterShort}
              </div>
              <img
                className="evidence-img"
                src={assetUrl(session.id, ev.assetFile)}
                alt={`${ev.title} — ${t.afterShort}`}
                onClick={() => setLightboxUrl(assetUrl(session.id, ev.assetFile!))}
              />
            </div>
          </div>
        )}

        {ev.kind !== 'before_after' && ev.assetFile && (
          <img
            className="evidence-img"
            src={assetUrl(session.id, ev.assetFile)}
            alt={ev.title}
            onClick={() => setLightboxUrl(assetUrl(session.id, ev.assetFile!))}
          />
        )}

        {ev.content && <pre className="code-pre">{ev.content}</pre>}
      </div>
    );
  };

  if (session.verificationScenarios.length === 0 && session.docUpdates.length === 0) {
    return (
      <div className="empty-state card">
        <ShieldCheck size={28} color="var(--green)" />
        <h3>{t.verificationEmptyTitle}</h3>
        <p>{t.verificationEmptyDesc}</p>
      </div>
    );
  }

  return (
    <div className="content-container">
      {showTips && (
        <div className="tip-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Info size={16} color="var(--accent)" style={{ flexShrink: 0 }} />
            <span>{t.verificationTipBanner}</span>
          </div>
          <button className="btn btn-sm" onClick={onToggleTips}>
            {t.hideTips}
          </button>
        </div>
      )}

      {/* Local Services Health Check Strip */}
      {healthServices.length > 0 && (
        <section className="card" style={{ padding: '14px 18px' }}>
          <div className="card-header" style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Activity size={16} color="var(--cyan)" />
              <strong style={{ fontSize: 14 }}>
                {isRu ? 'Локальные сервисы (Health Check)' : 'Local Services Health Check'}
              </strong>
            </div>
            <button
              className="btn btn-sm btn-primary"
              disabled={checkingHealth}
              onClick={handleCheckLocalServices}
            >
              <Activity size={12} />
              {checkingHealth
                ? isRu
                  ? 'Проверяю...'
                  : 'Checking...'
                : isRu
                  ? 'Проверить все локально'
                  : 'Ping Local Services'}
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {healthServices.map((svc) => {
              const res = healthMap[svc.id];
              return (
                <div
                  key={svc.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 10px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-elevated)',
                    border: `1px solid ${res ? (res.ok ? 'var(--green)' : 'var(--red)') : 'var(--border)'}`,
                    fontSize: 12.5,
                  }}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: res
                        ? res.ok
                          ? 'var(--green)'
                          : 'var(--red)'
                        : 'var(--text-dim)',
                    }}
                  />
                  <strong>{svc.name}</strong>
                  <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>
                    {res
                      ? res.ok
                        ? `UP (${res.statusCode} • ${res.latencyMs}ms)`
                        : `DOWN`
                      : svc.healthUrl}
                  </span>
                  {svc.localRunCommand && (
                    <button
                      className="btn btn-sm"
                      style={{ padding: '2px 6px' }}
                      title={svc.localRunCommand}
                      onClick={async () => {
                        await navigator.clipboard.writeText(svc.localRunCommand!);
                        setCopiedRunId(svc.id);
                        setTimeout(() => setCopiedRunId(null), 1500);
                      }}
                    >
                      {copiedRunId === svc.id ? <Check size={11} /> : <Copy size={11} />}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Top Strip */}
      <div className="card" style={{ padding: '14px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <span className="badge badge-green">
              {t.passedByAgent(passedCount, session.verificationScenarios.length)}
            </span>
            <span className="badge badge-accent">
              {t.verifiedByHuman(verifiedCount, session.verificationScenarios.length)}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            {session.phase === 'done' ? (
              <>
                <span className="badge badge-green" style={{ padding: '5px 12px', fontSize: 12.5 }}>
                  <CheckCircle2 size={14} /> {t.pbiClosed}
                </span>
                <Tooltip title={t.tips.reopenPbi.title} description={t.tips.reopenPbi.desc}>
                  <button
                    className="btn btn-sm"
                    onClick={async () => onUpdate(await api.reopenSession(session.id))}
                  >
                    <RotateCcw size={12} /> {t.reopenPbi}
                  </button>
                </Tooltip>
              </>
            ) : (
              <Tooltip title={t.tips.closePbi.title} description={t.tips.closePbi.desc}>
                <button
                  className="btn btn-sm btn-primary"
                  onClick={async () => onUpdate(await api.completeSession(session.id))}
                >
                  <CheckCircle2 size={14} /> {t.closePbi}
                </button>
              </Tooltip>
            )}
          </div>
        </div>
      </div>

      {/* Scenarios */}
      {session.verificationScenarios.map((sc) => {
        const borderColor =
          sc.humanVerdict === 'verified'
            ? 'var(--green)'
            : sc.humanVerdict === 'recheck'
              ? 'var(--amber)'
              : 'var(--border)';

        return (
          <section key={sc.id} className="card" style={{ borderColor }}>
            <div className="card-header" style={{ alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span className={`badge ${STATUS_BADGE[sc.status]}`}>
                    {sc.status.toUpperCase()}
                  </span>
                  <span className={`badge ${KIND_CLS[sc.kind] || 'badge-accent'}`}>
                    {t.verificationKinds[sc.kind]}
                  </span>
                  {sc.service && <span className="badge badge-neutral">{sc.service}</span>}
                </div>
                <h3 style={{ margin: 0, fontSize: 16 }}>{sc.title}</h3>
              </div>

              <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                <Tooltip
                  title={t.tips.verdictVerified.title}
                  description={t.tips.verdictVerified.desc}
                >
                  <button
                    className={`btn btn-sm ${sc.humanVerdict === 'verified' ? 'btn-success' : ''}`}
                    onClick={() => handleToggleVerdict(sc, 'verified')}
                  >
                    <CheckCircle2 size={13} /> {t.verdictVerified}
                  </button>
                </Tooltip>
                <Tooltip
                  title={t.tips.verdictRecheck.title}
                  description={t.tips.verdictRecheck.desc}
                >
                  <button
                    className={`btn btn-sm ${sc.humanVerdict === 'recheck' ? 'btn-warning' : ''}`}
                    onClick={() => handleToggleVerdict(sc, 'recheck')}
                  >
                    <RotateCcw size={13} /> {t.verdictRecheck}
                  </button>
                </Tooltip>
              </div>
            </div>

            {sc.steps.length > 0 && (
              <ol style={{ margin: '0 0 10px', paddingLeft: 20, fontSize: 13, color: 'var(--text-muted)' }}>
                {sc.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            )}

            <div className="grid-2" style={{ marginBottom: 12 }}>
              <div className="callout" style={{ marginTop: 0 }}>
                <div style={{ fontSize: 11, fontWeight: 650, color: 'var(--text-muted)' }}>
                  {t.expectedOutcome}
                </div>
                <div style={{ fontSize: 13, marginTop: 3 }}>{sc.expectedOutcome}</div>
              </div>
              {sc.actualOutcome && (
                <div className="callout callout-green" style={{ marginTop: 0 }}>
                  <div style={{ fontSize: 11, fontWeight: 650, color: 'var(--green)' }}>
                    {t.actualOutcome}
                  </div>
                  <div style={{ fontSize: 13, marginTop: 3 }}>{sc.actualOutcome}</div>
                </div>
              )}
            </div>

            {/* Attached Evidence */}
            {sc.evidence.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                {sc.evidence.map(renderEvidence)}
              </div>
            )}

            {/* Human Recheck Comment */}
            <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
              <input
                className="input"
                placeholder={t.recheckPlaceholder}
                value={comments[sc.id] ?? sc.humanComment ?? ''}
                onChange={(e) => setComments((prev) => ({ ...prev, [sc.id]: e.target.value }))}
              />
              <button
                className="btn btn-sm"
                onClick={async () => {
                  onUpdate(
                    await api.setVerificationVerdict(
                      session.id,
                      sc.id,
                      'recheck',
                      comments[sc.id] ?? sc.humanComment ?? ''
                    )
                  );
                  onNotify(t.toastVerdictSaved, 'info');
                }}
              >
                {t.sendRecheck}
              </button>
            </div>
          </section>
        );
      })}

      {/* Living Documentation Updates */}
      {session.docUpdates.length > 0 && (
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              <FileText size={17} color="var(--cyan)" />
              {t.livingDocsTitle}
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {session.docUpdates.map((doc) => (
              <div
                key={doc.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                  padding: 12,
                  background: 'var(--bg-elevated)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <a
                    className="code-ref-link"
                    href={buildCursorUri({ path: doc.docPath }, session.workspacePath)}
                  >
                    {doc.docPath}
                    {doc.section ? ` § ${doc.section}` : ''}
                  </a>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Tooltip title={t.tips.approveDoc.title} description={t.tips.approveDoc.desc}>
                      <button
                        className={`btn btn-sm ${
                          doc.status === 'approved' || doc.status === 'applied' ? 'btn-success' : ''
                        }`}
                        disabled={doc.status === 'applied'}
                        onClick={() => handleToggleDocStatus(doc.id, doc.status, 'approved')}
                      >
                        {doc.status === 'applied' ? t.appliedDoc : t.approveDocUpdate}
                      </button>
                    </Tooltip>
                    <Tooltip title={t.tips.skipDoc.title} description={t.tips.skipDoc.desc}>
                      <button
                        className={`btn btn-sm ${doc.status === 'skipped' ? 'btn-warning' : ''}`}
                        disabled={doc.status === 'applied'}
                        onClick={() => handleToggleDocStatus(doc.id, doc.status, 'skipped')}
                      >
                        {t.skipDoc}
                      </button>
                    </Tooltip>
                  </div>
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 6 }}>
                  <strong>{t.reasonLabel}</strong> {doc.reason}
                </div>
                <div style={{ fontSize: 13, marginTop: 4 }}>{doc.proposedChange}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Modal for Screenshots */}
      {lightboxUrl && (
        <div className="modal-backdrop" onClick={() => setLightboxUrl(null)}>
          <img className="modal-img" src={lightboxUrl} alt="Evidence preview" />
        </div>
      )}
    </div>
  );
};
