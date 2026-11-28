#!/usr/bin/env node
import { spawn } from 'node:child_process';
import path from 'node:path';
import { SessionStore, resolveDataDir } from './store.js';
import {
  DEFAULT_PORT,
  isUiServerRunning,
  notifyExternalUiServer,
  startUiServer,
} from './http-server.js';
import { runStdioMcpServer } from './mcp-server.js';
import { initCursorWorkspace } from './templates.js';
import { seedDemoSession } from './seed.js';

interface ParsedArgs {
  command: string;
  port: number;
  dataDir?: string;
  noOpen: boolean;
  targetDir: string;
}

function parseArgs(argv: string[]): ParsedArgs {
  const args = argv.slice(2);
  let command = 'help';
  let port = DEFAULT_PORT;
  let dataDir: string | undefined;
  let noOpen = false;
  let targetDir = process.cwd();

  const positional: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--port' || a === '-p') {
      port = Number(args[++i] || DEFAULT_PORT);
    } else if (a === '--data-dir' || a === '-d') {
      dataDir = args[++i];
    } else if (a === '--no-open') {
      noOpen = true;
    } else if (a === '--help' || a === '-h') {
      command = 'help';
    } else if (!a.startsWith('-')) {
      positional.push(a);
    }
  }

  if (positional[0]) command = positional[0];
  if (positional[1]) targetDir = path.resolve(positional[1]);

  return { command, port, dataDir, noOpen, targetDir };
}

function openBrowser(url: string): void {
  try {
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    // non-fatal
  }
}

function printHelp(): void {
  console.log(`
devbrief — MCP-controlled local workbench for AI-assisted engineering

Usage:
  devbrief mcp [--port 4310] [--data-dir <path>]
      Run as stdio MCP server for Cursor (auto-starts local Web UI if not running).

  devbrief ui [--port 4310] [--no-open] [--data-dir <path>]
      Start the local Web UI server and open it in your browser.

  devbrief init [workspace-dir]
      Create .cursor/rules/devbrief-workflow.mdc and register "devbrief" in .cursor/mcp.json.

  devbrief demo [--port 4310] [--no-open]
      Seed a realistic Python + C# monorepo demo PBI session and launch the Web UI.

  devbrief status [--port 4310] [--data-dir <path>]
      Show storage path, UI server status, and active sessions.

Environment variables:
  DEVBRIEF_PORT                  Local UI port (default: 4310)
  DEVBRIEF_DATA_DIR              Custom session storage directory (default: ~/.devbrief/data)
  DEVBRIEF_WORKITEM_URL_TEMPLATE Optional custom DevOps/Jira URL template (e.g. https://devops.corp.com/Org/Proj/_workitems/edit/{num})
`);
}

async function main(): Promise<void> {
  const opts = parseArgs(process.argv);
  const store = new SessionStore(opts.dataDir);
  const uiUrl = `http://127.0.0.1:${opts.port}`;

  switch (opts.command) {
    case 'mcp': {
      // NEVER log to stdout in MCP stdio mode!
      const alreadyRunning = await isUiServerRunning(opts.port);
      let embeddedServer: Awaited<ReturnType<typeof startUiServer>> | undefined;

      if (!alreadyRunning) {
        try {
          embeddedServer = await startUiServer(store, opts.port);
          process.stderr.write(`[devbrief] Local Web UI listening at ${embeddedServer.url}\n`);
        } catch (err) {
          process.stderr.write(
            `[devbrief] Could not bind UI port ${opts.port} (${err instanceof Error ? err.message : String(err)}); continuing in MCP-only mode.\n`
          );
        }
      } else {
        process.stderr.write(`[devbrief] Connected to existing Web UI at ${uiUrl}\n`);
      }

      const cleanup = async () => {
        if (embeddedServer) await embeddedServer.close();
        process.exit(0);
      };
      process.on('SIGINT', cleanup);
      process.on('SIGTERM', cleanup);

      await runStdioMcpServer({
        store,
        uiBaseUrl: uiUrl,
        onMutate: (sessionId) => {
          if (!embeddedServer) {
            notifyExternalUiServer(opts.port, sessionId);
          }
        },
      });
      return;
    }

    case 'ui': {
      const running = await isUiServerRunning(opts.port);
      if (running) {
        console.log(`DevBrief Web UI is already running at ${uiUrl}`);
        if (!opts.noOpen) openBrowser(uiUrl);
        return;
      }

      const server = await startUiServer(store, opts.port);
      console.log(`DevBrief Web UI running at ${server.url}`);
      console.log(`Data directory: ${store.dataDir}`);
      console.log('Press Ctrl+C to stop.');
      if (!opts.noOpen) openBrowser(server.url);

      process.on('SIGINT', async () => {
        await server.close();
        process.exit(0);
      });
      return;
    }

    case 'demo': {
      const demo = seedDemoSession(store, opts.targetDir);
      console.log(`Seeded demo session: ${demo.id} — "${demo.title}"`);
      const demoUrl = `${uiUrl}/?session=${encodeURIComponent(demo.id)}`;
      const running = await isUiServerRunning(opts.port);
      if (running) {
        notifyExternalUiServer(opts.port, demo.id);
        console.log(`Opened in running DevBrief UI: ${demoUrl}`);
        if (!opts.noOpen) openBrowser(demoUrl);
        return;
      }
      const server = await startUiServer(store, opts.port);
      console.log(`DevBrief Web UI running at ${demoUrl}`);
      console.log('Press Ctrl+C to stop.');
      if (!opts.noOpen) openBrowser(demoUrl);
      process.on('SIGINT', async () => {
        await server.close();
        process.exit(0);
      });
      return;
    }

    case 'init': {
      const res = initCursorWorkspace(opts.targetDir);
      console.log(`Initialized DevBrief in: ${opts.targetDir}`);
      console.log(`  ✓ Cursor rule written: ${res.ruleFile}`);
      console.log(
        res.mcpUpdated
          ? `  ✓ Registered "devbrief" MCP server in: ${res.mcpFile}`
          : `  • "devbrief" already present in: ${res.mcpFile}`
      );
      console.log('\nNext steps:');
      console.log('  1. Restart Cursor (or reload MCP servers in Cursor Settings -> MCP).');
      console.log('  2. Ask Cursor: "Start PBI #12345 using devbrief — onboard me into the context first"');
      return;
    }

    case 'status': {
      const running = await isUiServerRunning(opts.port);
      const sessions = store.listSessions();
      console.log(`DevBrief Status`);
      console.log(`  Data dir : ${resolveDataDir(opts.dataDir)}`);
      console.log(`  Web UI   : ${running ? `RUNNING (${uiUrl})` : `STOPPED (port ${opts.port})`}`);
      console.log(`  Sessions : ${sessions.length}`);
      for (const s of sessions.slice(0, 10)) {
        console.log(
          `    - ${s.id} [${s.phase}] ${s.title} (feedback: ${s.counts.pendingFeedback}, review pending: ${s.counts.reviewPending})`
        );
      }
      return;
    }

    default:
      printHelp();
  }
}

main().catch((err) => {
  process.stderr.write(`[devbrief] Fatal error: ${err instanceof Error ? err.stack || err.message : String(err)}\n`);
  process.exit(1);
});
