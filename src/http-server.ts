import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { SessionStore } from './store.js';
import type { FeedbackKind, FeedbackTargetType } from './types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_PORT = Number(process.env.DEVBRIEF_PORT || 4310);

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
};

function sendJson(res: http.ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readJsonBody<T = Record<string, unknown>>(req: http.IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {} as T;
  return JSON.parse(raw) as T;
}

export async function isUiServerRunning(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.get(
      { host: '127.0.0.1', port, path: '/api/health', timeout: 800 },
      (res) => {
        res.resume();
        resolve(res.statusCode === 200);
      }
    );
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

export function notifyExternalUiServer(port: number, sessionId: string): void {
  const payload = JSON.stringify({ sessionId });
  const req = http.request(
    {
      host: '127.0.0.1',
      port,
      path: '/api/internal/notify',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
      },
      timeout: 800,
    },
    (res) => res.resume()
  );
  req.on('error', () => {
    // ignore if UI server is not running
  });
  req.end(payload);
}

export interface RunningUiServer {
  server: http.Server;
  port: number;
  url: string;
  close: () => Promise<void>;
}

export async function startUiServer(
  store: SessionStore,
  port: number = DEFAULT_PORT
): Promise<RunningUiServer> {
  const webDistDir = path.resolve(__dirname, 'web');
  const sseClients = new Set<http.ServerResponse>();

  const broadcast = (payload: Record<string, unknown>) => {
    const data = `data: ${JSON.stringify(payload)}\n\n`;
    for (const client of sseClients) {
      try {
        client.write(data);
      } catch {
        sseClients.delete(client);
      }
    }
  };

  store.startWatching();
  const onStoreChange = (info: Record<string, unknown>) => {
    broadcast({ type: 'update', ...info, ts: Date.now() });
  };
  store.on('change', onStoreChange);

  const server = http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || '/', `http://127.0.0.1:${port}`);
      const pathname = decodeURIComponent(urlObj.pathname);
      const method = req.method || 'GET';

      // CORS for local Vite dev server
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      if (method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      // Health check
      if (method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, { ok: true, dataDir: store.dataDir, port });
        return;
      }

      // Cross-process notification endpoint
      if (method === 'POST' && pathname === '/api/internal/notify') {
        const body = await readJsonBody<{ sessionId?: string }>(req);
        broadcast({ type: 'update', sessionId: body.sessionId, ts: Date.now() });
        sendJson(res, 200, { ok: true });
        return;
      }

      // Server-Sent Events stream for real-time updates
      if (method === 'GET' && pathname === '/api/events') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive',
        });
        res.write(`data: ${JSON.stringify({ type: 'connected', ts: Date.now() })}\n\n`);
        sseClients.add(res);
        const keepAlive = setInterval(() => {
          try {
            res.write(': ping\n\n');
          } catch {
            clearInterval(keepAlive);
          }
        }, 25000);
        req.on('close', () => {
          clearInterval(keepAlive);
          sseClients.delete(res);
        });
        return;
      }

      // Global DevBrief config (e.g. custom corporate DevOps/Jira URL template)
      if (method === 'GET' && pathname === '/api/config') {
        sendJson(res, 200, store.getConfig());
        return;
      }

      if (method === 'POST' && pathname === '/api/config') {
        const body = await readJsonBody<{
          workItemUrlTemplate?: string;
          workItemLabel?: string;
        }>(req);
        const saved = store.saveConfig(body);
        sendJson(res, 200, saved);
        return;
      }

      // List sessions
      if (method === 'GET' && pathname === '/api/sessions') {
        sendJson(res, 200, {
          dataDir: store.dataDir,
          sessions: store.listSessions(),
        });
        return;
      }

      // Session-scoped API routes
      const sessionMatch = pathname.match(/^\/api\/sessions\/([^/]+)(\/.*)?$/);
      if (sessionMatch) {
        const sessionId = sessionMatch[1];
        const subPath = sessionMatch[2] || '';

        // GET full session
        if (method === 'GET' && subPath === '') {
          const session = store.getSession(sessionId);
          if (!session) {
            sendJson(res, 404, { error: 'Session not found' });
            return;
          }
          sendJson(res, 200, session);
          return;
        }

        // DELETE session
        if (method === 'DELETE' && subPath === '') {
          const deleted = store.deleteSession(sessionId);
          sendJson(res, deleted ? 200 : 404, { ok: deleted });
          return;
        }

        // GET asset file (screenshots)
        const assetMatch = subPath.match(/^\/assets\/([^/]+)$/);
        if (method === 'GET' && assetMatch) {
          const assetPath = store.resolveAssetPath(sessionId, assetMatch[1]);
          if (!assetPath) {
            res.writeHead(404);
            res.end('Asset not found');
            return;
          }
          const ext = path.extname(assetPath).toLowerCase();
          res.writeHead(200, {
            'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
            'Cache-Control': 'public, max-age=3600',
          });
          fs.createReadStream(assetPath).pipe(res);
          return;
        }

        // PATCH session metadata (e.g., custom work item URL / ID)
        if (method === 'PATCH' && subPath === '/meta') {
          const body = await readJsonBody<{
            pbiUrl?: string | null;
            pbiId?: string;
            title?: string;
          }>(req);
          const updated = store.updateSession(sessionId, (s) => {
            if (body.pbiUrl !== undefined) {
              s.pbiUrl = body.pbiUrl?.trim() || undefined;
            }
            if (body.pbiId !== undefined && body.pbiId.trim()) {
              s.pbiId = body.pbiId.trim();
            }
            if (body.title !== undefined && body.title.trim()) {
              s.title = body.title.trim();
            }
          });
          sendJson(res, 200, updated);
          return;
        }

        // Human actions from Web UI
        if (method === 'POST' && subPath === '/walkthrough/toggle') {
          const body = await readJsonBody<{ stepId: string; understood: boolean }>(req);
          const updated = store.updateSession(sessionId, (s) => {
            const step = s.walkthrough.find((w) => w.id === body.stepId);
            if (!step) throw new Error('Step not found');
            step.humanUnderstood = Boolean(body.understood);
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/blast-radius/update') {
          const body = await readJsonBody<{
            id: string;
            humanApproved?: boolean;
            humanNote?: string;
            invariant?: string;
          }>(req);
          const updated = store.updateSession(sessionId, (s) => {
            const item = s.blastRadius.find((b) => b.id === body.id);
            if (!item) throw new Error('Blast radius item not found');
            if (body.humanApproved !== undefined) item.humanApproved = body.humanApproved;
            if (body.humanNote !== undefined) item.humanNote = body.humanNote;
            if (body.invariant !== undefined && body.invariant.trim()) {
              item.invariant = body.invariant.trim();
            }
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/blast-radius/add') {
          const body = await readJsonBody<{
            service: string;
            area: string;
            riskLevel?: 'critical' | 'high' | 'medium' | 'low';
            invariant: string;
            whatCouldBreak?: string;
          }>(req);
          if (!body.invariant?.trim()) {
            sendJson(res, 400, { error: 'Invariant text is required' });
            return;
          }
          const updated = store.updateSession(sessionId, (s) => {
            s.blastRadius.push({
              id: `br-human-${crypto.randomBytes(3).toString('hex')}`,
              service: body.service?.trim() || 'custom',
              area: body.area?.trim() || 'Human-added constraint',
              riskLevel: body.riskLevel || 'high',
              howItCurrentlyWorks: 'Added manually by the developer as a mandatory safeguard.',
              whatCouldBreak: body.whatCouldBreak?.trim() || 'Could cause regression if overlooked.',
              invariant: body.invariant.trim(),
              codeRefs: [],
              humanApproved: true,
              addedByHuman: true,
            });
          });
          sendJson(res, 200, updated);
          return;
        }

        const brDeleteMatch = subPath.match(/^\/blast-radius\/([^/]+)$/);
        if (method === 'DELETE' && brDeleteMatch) {
          const itemId = decodeURIComponent(brDeleteMatch[1]);
          const updated = store.updateSession(sessionId, (s) => {
            s.blastRadius = s.blastRadius.filter((b) => b.id !== itemId);
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/open-questions/answer') {
          const body = await readJsonBody<{ id: string; answer: string }>(req);
          const updated = store.updateSession(sessionId, (s) => {
            const q = s.openQuestions.find((item) => item.id === body.id);
            if (!q) throw new Error('Open question not found');
            q.humanAnswer = body.answer;
            q.answeredAt = new Date().toISOString();
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/open-questions/clear') {
          const body = await readJsonBody<{ id: string }>(req);
          const updated = store.updateSession(sessionId, (s) => {
            const q = s.openQuestions.find((item) => item.id === body.id);
            if (!q) throw new Error('Open question not found');
            q.humanAnswer = undefined;
            q.answeredAt = undefined;
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/feedback') {
          const body = await readJsonBody<{
            targetType: FeedbackTargetType;
            targetId?: string;
            targetLabel?: string;
            kind: FeedbackKind;
            message: string;
          }>(req);
          if (!body.message?.trim()) {
            sendJson(res, 400, { error: 'Message is required' });
            return;
          }
          const updated = store.updateSession(sessionId, (s) => {
            s.feedback.push({
              id: `fb-${crypto.randomBytes(4).toString('hex')}`,
              targetType: body.targetType || 'general',
              targetId: body.targetId,
              targetLabel: body.targetLabel,
              kind: body.kind || 'question',
              message: body.message.trim(),
              createdAt: new Date().toISOString(),
              status: 'pending',
            });
          });
          sendJson(res, 200, updated);
          return;
        }

        const fbItemMatch = subPath.match(/^\/feedback\/([^/]+)$/);
        if (method === 'DELETE' && fbItemMatch) {
          const fbId = decodeURIComponent(fbItemMatch[1]);
          const updated = store.updateSession(sessionId, (s) => {
            s.feedback = s.feedback.filter((f) => f.id !== fbId);
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'PATCH' && fbItemMatch) {
          const fbId = decodeURIComponent(fbItemMatch[1]);
          const body = await readJsonBody<{ message?: string; status?: 'pending' | 'answered' | 'resolved' }>(req);
          const updated = store.updateSession(sessionId, (s) => {
            const item = s.feedback.find((f) => f.id === fbId);
            if (!item) throw new Error('Feedback not found');
            if (body.message !== undefined && body.message.trim()) item.message = body.message.trim();
            if (body.status !== undefined) item.status = body.status;
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/feedback/resolve') {
          const body = await readJsonBody<{ feedbackId: string }>(req);
          const updated = store.updateSession(sessionId, (s) => {
            const item = s.feedback.find((f) => f.id === body.feedbackId);
            if (!item) throw new Error('Feedback not found');
            item.status = 'resolved';
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/approve-spec') {
          const updated = store.updateSession(sessionId, (s) => {
            s.phase = 'spec_approved';
            s.specApprovedAt = new Date().toISOString();
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/unapprove-spec') {
          const updated = store.updateSession(sessionId, (s) => {
            s.phase = 'onboarding';
            s.specApprovedAt = undefined;
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/review/verdict') {
          const body = await readJsonBody<{
            cardId: string;
            verdict: 'pending' | 'approved' | 'ask_why' | 'request_change';
            comment?: string;
          }>(req);
          const updated = store.updateSession(sessionId, (s) => {
            const card = s.reviewCards.find((c) => c.id === body.cardId);
            if (!card) throw new Error('Review card not found');
            card.humanVerdict = body.verdict;
            if (body.comment !== undefined) card.humanComment = body.comment;
            card.updatedAt = new Date().toISOString();
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/review/approve-boilerplate') {
          const now = new Date().toISOString();
          const updated = store.updateSession(sessionId, (s) => {
            for (const c of s.reviewCards) {
              if (c.category === 'boilerplate' && c.humanVerdict === 'pending') {
                c.humanVerdict = 'approved';
                c.updatedAt = now;
              }
            }
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/approve-review') {
          const updated = store.updateSession(sessionId, (s) => {
            s.phase = 'verification';
            s.reviewApprovedAt = new Date().toISOString();
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/verification/verdict') {
          const body = await readJsonBody<{
            scenarioId: string;
            verdict: 'pending' | 'verified' | 'recheck';
            comment?: string;
          }>(req);
          const updated = store.updateSession(sessionId, (s) => {
            const sc = s.verificationScenarios.find((v) => v.id === body.scenarioId);
            if (!sc) throw new Error('Scenario not found');
            sc.humanVerdict = body.verdict;
            if (body.comment !== undefined) sc.humanComment = body.comment;
            sc.updatedAt = new Date().toISOString();
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/doc-updates/status') {
          const body = await readJsonBody<{
            id: string;
            status: 'proposed' | 'approved' | 'skipped' | 'applied';
          }>(req);
          const updated = store.updateSession(sessionId, (s) => {
            const doc = s.docUpdates.find((d) => d.id === body.id);
            if (!doc) throw new Error('Doc proposal not found');
            doc.status = body.status;
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/complete') {
          const updated = store.updateSession(sessionId, (s) => {
            s.phase = 'done';
            s.agentActivity = undefined;
          });
          sendJson(res, 200, updated);
          return;
        }

        if (method === 'POST' && subPath === '/reopen') {
          const updated = store.updateSession(sessionId, (s) => {
            s.phase = 'verification';
          });
          sendJson(res, 200, updated);
          return;
        }
      }

      // Static Web UI serving
      if (method === 'GET') {
        const cleanRel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
        let filePath = path.join(webDistDir, cleanRel);
        if (!filePath.startsWith(webDistDir)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
          filePath = path.join(webDistDir, 'index.html');
        }
        if (fs.existsSync(filePath)) {
          const ext = path.extname(filePath).toLowerCase();
          res.writeHead(200, {
            'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          });
          fs.createReadStream(filePath).pipe(res);
          return;
        }
      }

      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found (have you built the web UI with `npm run build`?)');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      sendJson(res, 500, { error: msg });
    }
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve());
  });

  return {
    server,
    port,
    url: `http://127.0.0.1:${port}`,
    close: async () => {
      store.off('change', onStoreChange);
      store.stopWatching();
      for (const c of sseClients) c.end();
      sseClients.clear();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}
