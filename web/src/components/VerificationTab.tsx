import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  FileText,
  Image as ImageIcon,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type { DevBriefSession, EvidenceItem, VerificationKind } from '../types';
import type { Translations } from '../i18n';
import { api, assetUrl, buildCursorUri } from '../api';

interface VerificationTabProps {
  session: DevBriefSession;
  t: Translations;
  onUpdate: (session: DevBriefSession) => void;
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

export const VerificationTab: React.FC<VerificationTabProps> = ({ session, t, onUpdate }) => {
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, string>>({});

  const passedCount = session.verificationScenarios.filter((v) => v.status === 'passed').length;
  const verifiedCount = session.verificationScenarios.filter(
    (v) => v.humanVerdict === 'verified'
  ).length;

  const handleVerdict = async (scenarioId: string, verdict: 'verified' | 'recheck') => {
    onUpdate(
      await api.setVerificationVerdict(session.id, scenarioId, verdict, comments[scenarioId])
    );
  };

  const handleDocStatus = async (id: string, status: 'approved' | 'skipped') => {
    onUpdate(await api.setDocUpdateStatus(session.id, id, status));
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

          <button
            className={`btn btn-sm ${session.phase === 'done' ? 'btn-success' : 'btn-primary'}`}
            onClick={async () => onUpdate(await api.completeSession(session.id))}
          >
            <CheckCircle2 size={14} />
            {session.phase === 'done' ? t.pbiClosed : t.closePbi}
          </button>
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
                <button
                  className={`btn btn-sm ${sc.humanVerdict === 'verified' ? 'btn-success' : ''}`}
                  onClick={() => handleVerdict(sc.id, 'verified')}
                >
                  <CheckCircle2 size={13} /> {t.verdictVerified}
                </button>
                <button
                  className={`btn btn-sm ${sc.humanVerdict === 'recheck' ? 'btn-warning' : ''}`}
                  onClick={() => handleVerdict(sc.id, 'recheck')}
                >
                  <RotateCcw size={13} /> {t.verdictRecheck}
                </button>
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
              <button className="btn btn-sm" onClick={() => handleVerdict(sc.id, 'recheck')}>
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <a
                    className="code-ref-link"
                    href={buildCursorUri({ path: doc.docPath }, session.workspacePath)}
                  >
                    {doc.docPath}
                    {doc.section ? ` § ${doc.section}` : ''}
                  </a>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className={`btn btn-sm ${doc.status === 'approved' || doc.status === 'applied' ? 'btn-success' : ''}`}
                      onClick={() => handleDocStatus(doc.id, 'approved')}
                    >
                      {doc.status === 'applied' ? t.appliedDoc : t.approveDocUpdate}
                    </button>
                    <button
                      className={`btn btn-sm ${doc.status === 'skipped' ? 'btn-warning' : ''}`}
                      onClick={() => handleDocStatus(doc.id, 'skipped')}
                    >
                      {t.skipDoc}
                    </button>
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
