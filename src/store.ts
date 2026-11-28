import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import type { DevBriefSession, SessionSummary } from './types.js';

export interface DevBriefConfig {
  workItemUrlTemplate?: string;
  workItemLabel?: string;
}

export function resolveWorkItemUrl(
  pbiId: string | undefined,
  explicitUrl: string | undefined,
  config: DevBriefConfig
): string | undefined {
  if (explicitUrl?.trim()) return explicitUrl.trim();
  const template =
    config.workItemUrlTemplate?.trim() || process.env.DEVBRIEF_WORKITEM_URL_TEMPLATE?.trim();
  if (!template || !pbiId?.trim()) return undefined;
  const rawId = pbiId.trim();
  const numericMatch = rawId.match(/\d+/);
  const num = numericMatch ? numericMatch[0] : rawId;
  return template
    .replace(/\{id\}/gi, encodeURIComponent(rawId))
    .replace(/\{num\}/gi, encodeURIComponent(num));
}

export function resolveDataDir(explicitDir?: string): string {
  if (explicitDir) return path.resolve(explicitDir);
  if (process.env.DEVBRIEF_DATA_DIR) return path.resolve(process.env.DEVBRIEF_DATA_DIR);
  return path.join(os.homedir(), '.devbrief', 'data');
}

export function sanitizeId(input: string): string {
  const cleaned = input
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `session-${Date.now()}`;
}

export function computeSessionSummary(s: DevBriefSession): SessionSummary {
  return {
    id: s.id,
    title: s.title,
    pbiId: s.pbiId,
    workspacePath: s.workspacePath,
    phase: s.phase,
    agentActivity: s.agentActivity,
    updatedAt: s.updatedAt,
    counts: {
      walkthroughTotal: s.walkthrough.length,
      walkthroughUnderstood: s.walkthrough.filter((w) => w.humanUnderstood).length,
      openQuestionsUnanswered: s.openQuestions.filter((q) => !q.humanAnswer?.trim()).length,
      pendingFeedback: s.feedback.filter((f) => f.status === 'pending').length,
      reviewPending: s.reviewCards.filter((c) => c.humanVerdict === 'pending').length,
      reviewChangeRequests: s.reviewCards.filter(
        (c) => c.humanVerdict === 'request_change' || c.humanVerdict === 'ask_why'
      ).length,
      verificationPassed: s.verificationScenarios.filter((v) => v.status === 'passed').length,
      verificationTotal: s.verificationScenarios.length,
    },
  };
}

export class SessionStore extends EventEmitter {
  public readonly dataDir: string;
  public readonly sessionsDir: string;
  private watcher?: fs.FSWatcher;
  private debounceTimer?: NodeJS.Timeout;

  constructor(dataDir?: string) {
    super();
    this.dataDir = resolveDataDir(dataDir);
    this.sessionsDir = path.join(this.dataDir, 'sessions');
    fs.mkdirSync(this.sessionsDir, { recursive: true });
  }

  public sessionDir(id: string): string {
    return path.join(this.sessionsDir, sanitizeId(id));
  }

  public sessionFile(id: string): string {
    return path.join(this.sessionDir(id), 'session.json');
  }

  public assetsDir(id: string): string {
    const dir = path.join(this.sessionDir(id), 'assets');
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  public startWatching(): void {
    if (this.watcher) return;
    try {
      this.watcher = fs.watch(this.sessionsDir, { recursive: true }, (_event, filename) => {
        if (!filename) return;
        if (filename.endsWith('.tmp')) return;
        if (this.debounceTimer) clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
          this.emit('change', { filename });
        }, 120);
      });
    } catch {
      // Fallback: platforms without recursive watch still get in-process + HTTP notify events
    }
  }

  public stopWatching(): void {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.watcher?.close();
    this.watcher = undefined;
  }

  public listSessions(): SessionSummary[] {
    if (!fs.existsSync(this.sessionsDir)) return [];
    const entries = fs.readdirSync(this.sessionsDir, { withFileTypes: true });
    const summaries: SessionSummary[] = [];
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const session = this.getSession(entry.name);
      if (session) summaries.push(computeSessionSummary(session));
    }
    return summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  public getSession(id: string): DevBriefSession | null {
    const file = this.sessionFile(id);
    if (!fs.existsSync(file)) return null;
    try {
      const raw = fs.readFileSync(file, 'utf8');
      return JSON.parse(raw) as DevBriefSession;
    } catch {
      return null;
    }
  }

  public saveSession(session: DevBriefSession): DevBriefSession {
    const cleanId = sanitizeId(session.id);
    session.id = cleanId;
    session.updatedAt = new Date().toISOString();

    const dir = this.sessionDir(cleanId);
    fs.mkdirSync(dir, { recursive: true });

    const file = this.sessionFile(cleanId);
    const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(session, null, 2), 'utf8');
    fs.renameSync(tmp, file);

    this.emit('change', { sessionId: cleanId });
    return session;
  }

  public updateSession(
    id: string,
    updater: (session: DevBriefSession) => void
  ): DevBriefSession {
    const session = this.getSession(id);
    if (!session) {
      throw new Error(`Session "${id}" not found`);
    }
    updater(session);
    return this.saveSession(session);
  }

  public deleteSession(id: string): boolean {
    const dir = this.sessionDir(id);
    if (!fs.existsSync(dir)) return false;
    fs.rmSync(dir, { recursive: true, force: true });
    this.emit('change', { sessionId: id, deleted: true });
    return true;
  }

  public copyAssetFile(sessionId: string, sourceFilePath: string, preferredName?: string): string {
    const absSource = path.resolve(sourceFilePath);
    if (!fs.existsSync(absSource)) {
      throw new Error(`Asset file not found: ${absSource}`);
    }
    const ext = path.extname(absSource) || '.png';
    const base = preferredName
      ? sanitizeId(path.basename(preferredName, path.extname(preferredName)))
      : sanitizeId(path.basename(absSource, ext));
    const filename = `${base}-${Date.now().toString(36)}${ext.toLowerCase()}`;
    const dest = path.join(this.assetsDir(sessionId), filename);
    fs.copyFileSync(absSource, dest);
    return filename;
  }

  public saveAssetBuffer(sessionId: string, filenameBase: string, ext: string, content: Buffer | string): string {
    const cleanExt = ext.startsWith('.') ? ext : `.${ext}`;
    const filename = `${sanitizeId(filenameBase)}-${Date.now().toString(36)}${cleanExt}`;
    const dest = path.join(this.assetsDir(sessionId), filename);
    fs.writeFileSync(dest, content);
    return filename;
  }

  public resolveAssetPath(sessionId: string, filename: string): string | null {
    const safeName = path.basename(filename);
    const full = path.join(this.assetsDir(sessionId), safeName);
    if (!fs.existsSync(full)) return null;
    return full;
  }

  public configFile(): string {
    return path.join(this.dataDir, 'config.json');
  }

  public getConfig(): DevBriefConfig {
    const file = this.configFile();
    let saved: DevBriefConfig = {};
    if (fs.existsSync(file)) {
      try {
        saved = JSON.parse(fs.readFileSync(file, 'utf8')) as DevBriefConfig;
      } catch {
        saved = {};
      }
    }
    return {
      workItemUrlTemplate:
        saved.workItemUrlTemplate ?? process.env.DEVBRIEF_WORKITEM_URL_TEMPLATE ?? '',
      workItemLabel: saved.workItemLabel ?? '',
    };
  }

  public saveConfig(patch: Partial<DevBriefConfig>): DevBriefConfig {
    const current = this.getConfig();
    const next: DevBriefConfig = {
      workItemUrlTemplate:
        patch.workItemUrlTemplate !== undefined
          ? patch.workItemUrlTemplate.trim()
          : current.workItemUrlTemplate,
      workItemLabel:
        patch.workItemLabel !== undefined ? patch.workItemLabel.trim() : current.workItemLabel,
    };
    fs.mkdirSync(this.dataDir, { recursive: true });
    fs.writeFileSync(this.configFile(), JSON.stringify(next, null, 2) + '\n', 'utf8');
    this.emit('change', { configUpdated: true });
    return next;
  }
}
