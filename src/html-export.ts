import fs from 'node:fs';
import path from 'node:path';
import type { DevBriefConfig, SessionStore } from './store.js';
import { resolveWorkItemUrl } from './store.js';
import type { DevBriefSession } from './types.js';

function esc(s: string | undefined): string {
  if (!s) return '';
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inlineAssetDataUri(store: SessionStore, sessionId: string, filename?: string): string | null {
  if (!filename) return null;
  const full = store.resolveAssetPath(sessionId, filename);
  if (!full || !fs.existsSync(full)) return null;
  const ext = path.extname(full).toLowerCase();
  const mime =
    ext === '.svg'
      ? 'image/svg+xml'
      : ext === '.jpg' || ext === '.jpeg'
        ? 'image/jpeg'
        : ext === '.webp'
          ? 'image/webp'
          : ext === '.gif'
            ? 'image/gif'
            : 'image/png';
  const b64 = fs.readFileSync(full).toString('base64');
  return `data:${mime};base64,${b64}`;
}

export function generateStandaloneHtmlReport(
  session: DevBriefSession,
  store: SessionStore,
  config: DevBriefConfig
): string {
  const workItemUrl = resolveWorkItemUrl(session.pbiId, session.pbiUrl, config);
  const keyReview = session.reviewCards.filter((c) => c.category !== 'boilerplate');
  const boilerplateCount = session.reviewCards.length - keyReview.length;

  const scenariosHtml = session.verificationScenarios
    .map((sc) => {
      const evHtml = sc.evidence
        .map((ev) => {
          const beforeUri = inlineAssetDataUri(store, session.id, ev.beforeAssetFile);
          const mainUri = inlineAssetDataUri(store, session.id, ev.assetFile);
          let mediaHtml = '';
          if (ev.kind === 'before_after' && beforeUri && mainUri) {
            mediaHtml = `
              <div class="grid-2">
                <div><div class="pill">BEFORE</div><img src="${beforeUri}" alt="Before"/></div>
                <div><div class="pill pill-green">AFTER</div><img src="${mainUri}" alt="After"/></div>
              </div>`;
          } else if (mainUri) {
            mediaHtml = `<img src="${mainUri}" alt="${esc(ev.title)}"/>`;
          }
          const contentHtml = ev.content ? `<pre>${esc(ev.content)}</pre>` : '';
          return `
            <div class="evidence-box">
              <div class="ev-head"><strong>${esc(ev.title)}</strong> <span class="pill">${esc(ev.kind)}</span></div>
              ${ev.description ? `<p class="muted">${esc(ev.description)}</p>` : ''}
              ${mediaHtml}
              ${contentHtml}
            </div>`;
        })
        .join('\n');

      return `
        <div class="card">
          <div class="row">
            <span class="pill ${sc.status === 'passed' ? 'pill-green' : sc.status === 'failed' ? 'pill-red' : ''}">${esc(sc.status.toUpperCase())}</span>
            <span class="pill">${esc(sc.kind)}</span>
            ${sc.service ? `<span class="pill">${esc(sc.service)}</span>` : ''}
            ${sc.humanVerdict === 'verified' ? `<span class="pill pill-green">HUMAN VERIFIED ✓</span>` : ''}
          </div>
          <h3>${esc(sc.title)}</h3>
          <div class="grid-2">
            <div class="callout"><strong>Expected:</strong> ${esc(sc.expectedOutcome)}</div>
            ${sc.actualOutcome ? `<div class="callout callout-green"><strong>Actual:</strong> ${esc(sc.actualOutcome)}</div>` : ''}
          </div>
          ${evHtml}
        </div>`;
    })
    .join('\n');

  const reviewHtml = keyReview
    .map(
      (c) => `
      <div class="card">
        <div class="row">
          <span class="pill ${c.risk === 'critical' ? 'pill-red' : c.risk === 'high' ? 'pill-amber' : ''}">${esc(c.risk.toUpperCase())}</span>
          <span class="pill">${esc(c.category)}</span>
          ${c.service ? `<span class="pill">${esc(c.service)}</span>` : ''}
          <span class="pill ${c.humanVerdict === 'approved' ? 'pill-green' : ''}">Verdict: ${esc(c.humanVerdict)}</span>
        </div>
        <h3>${esc(c.title)}</h3>
        <p>${esc(c.summary)}</p>
        <div class="grid-2">
          ${c.beforeBehavior ? `<div class="callout"><strong>Before:</strong> ${esc(c.beforeBehavior)}</div>` : ''}
          <div class="callout callout-green"><strong>After:</strong> ${esc(c.afterBehavior)}</div>
        </div>
        ${c.whyAgentChoseThis ? `<div class="callout callout-amber"><strong>Agent Decision:</strong> ${esc(c.whyAgentChoseThis)}</div>` : ''}
        ${c.stackBridgeNote ? `<div class="callout callout-purple"><strong>Stack Bridge:</strong> ${esc(c.stackBridgeNote)}</div>` : ''}
        ${c.diffs.map((d) => `<div class="diff-file">${esc(d.filePath)}</div><pre>${esc(d.snippet)}</pre>`).join('')}
      </div>`
    )
    .join('\n');

  const invariantsHtml = session.blastRadius
    .map(
      (b) => `
      <div class="callout ${b.humanApproved ? 'callout-green' : 'callout-amber'}">
        <div class="row">
          <span class="pill">${esc(b.riskLevel.toUpperCase())}</span>
          <strong>${esc(b.service)} — ${esc(b.area)}</strong>
          ${b.humanApproved ? '<span class="pill pill-green">Approved ✓</span>' : ''}
        </div>
        <div style="margin-top:6px"><strong>Invariant:</strong> ${esc(b.invariant)}</div>
        <div class="muted" style="margin-top:4px">Risk: ${esc(b.whatCouldBreak)}</div>
      </div>`
    )
    .join('\n');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>DevBrief Evidence Pack — ${esc(session.pbiId || session.id)}</title>
  <style>
    body { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; background: #0b0f17; color: #e6edf7; margin: 0; padding: 28px 20px 60px; line-height: 1.55; }
    .wrap { max-width: 1080px; margin: 0 auto; }
    h1 { margin: 0 0 8px; font-size: 24px; }
    h2 { margin: 28px 0 12px; font-size: 18px; border-bottom: 1px solid #263249; padding-bottom: 6px; }
    h3 { margin: 10px 0 8px; font-size: 16px; }
    a { color: #60a5fa; }
    .card { background: #151d2e; border: 1px solid #263249; border-radius: 10px; padding: 16px 18px; margin-bottom: 14px; }
    .row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .pill { display: inline-block; padding: 2px 9px; border-radius: 99px; font-size: 11.5px; font-weight: 600; background: #1c263b; color: #cbd5e1; border: 1px solid #334155; }
    .pill-green { background: rgba(34,197,94,0.16); color: #86efac; border-color: #22c55e; }
    .pill-amber { background: rgba(245,158,11,0.16); color: #fcd34d; border-color: #f59e0b; }
    .pill-red { background: rgba(239,68,68,0.16); color: #fca5a5; border-color: #ef4444; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 8px; }
    @media (max-width: 820px) { .grid-2 { grid-template-columns: 1fr; } }
    .callout { background: #1c263b; border-left: 3px solid #3b82f6; padding: 10px 12px; border-radius: 6px; margin-top: 8px; font-size: 13.5px; }
    .callout-green { border-left-color: #22c55e; background: rgba(34,197,94,0.1); }
    .callout-amber { border-left-color: #f59e0b; background: rgba(245,158,11,0.1); }
    .callout-purple { border-left-color: #a855f7; background: rgba(168,85,247,0.12); }
    .evidence-box { background: #111827; border: 1px solid #263249; border-radius: 8px; padding: 12px; margin-top: 12px; }
    .ev-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    img { width: 100%; max-height: 460px; object-fit: contain; border-radius: 6px; border: 1px solid #334155; background: #0a0d14; margin-top: 6px; }
    pre { background: #0d1117; color: #e6edf3; padding: 12px; border-radius: 6px; overflow-x: auto; font-family: Consolas, monospace; font-size: 12.5px; margin: 8px 0 0; }
    .diff-file { font-family: Consolas, monospace; font-size: 12px; color: #93c5fd; margin-top: 10px; }
    .muted { color: #94a3b8; font-size: 13px; }
    .footer { margin-top: 36px; text-align: center; color: #64748b; font-size: 12px; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <div class="row" style="margin-bottom:8px">
        <span class="pill">${esc(session.pbiId || session.id)}</span>
        <span class="pill pill-green">Phase: ${esc(session.phase)}</span>
        ${workItemUrl ? `<a class="pill" href="${esc(workItemUrl)}" target="_blank" rel="noreferrer">Open Work Item ↗</a>` : ''}
      </div>
      <h1>${esc(session.title)}</h1>
      ${
        session.overview
          ? `<p>${esc(session.overview.tldr)}</p>
             <div class="callout"><strong>Business Goal:</strong> ${esc(session.overview.businessGoal)}</div>
             <div class="row" style="margin-top:10px">${session.overview.affectedServices.map((s) => `<span class="pill">${esc(s)}</span>`).join('')}</div>`
          : ''
      }
      ${session.humanNotes ? `<div class="callout callout-purple"><strong>Developer Notes:</strong><br/>${esc(session.humanNotes).replace(/\n/g, '<br/>')}</div>` : ''}
    </div>

    ${invariantsHtml ? `<h2>Blast Radius & Verified Invariants (${session.blastRadius.length})</h2>${invariantsHtml}` : ''}

    ${reviewHtml ? `<h2>Decision-First Code Review (${keyReview.length} key cards${boilerplateCount ? `, ${boilerplateCount} boilerplate skipped` : ''})</h2>${reviewHtml}` : ''}

    ${scenariosHtml ? `<h2>Verification & Regression Evidence Pack (${session.verificationScenarios.length})</h2>${scenariosHtml}` : ''}

    <div class="footer">Generated locally by DevBrief (${new Date().toISOString()}) — 100% self-contained HTML Evidence Pack</div>
  </div>
</body>
</html>`;
}
