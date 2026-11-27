import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export interface WorkspaceRepoInfo {
  name: string;
  path: string;
  relativePath: string;
  stacks: string[];
  branch?: string;
  dirtyFilesCount: number;
  changedFiles: string[];
}

export interface WorkspaceScanResult {
  workspacePath: string;
  rootDocs: string[];
  reposDirExists: boolean;
  repos: WorkspaceRepoInfo[];
}

const DOC_EXTENSIONS = new Set(['.md', '.mdx', '.txt', '.adoc', '.yaml', '.yml', '.json']);
const IGNORE_DIRS = new Set([
  '.git',
  'node_modules',
  '.cursor',
  '.vscode',
  '.devbrief',
  'dist',
  'build',
  'bin',
  'obj',
  '__pycache__',
  '.venv',
  'venv',
]);

function detectStacks(repoPath: string): string[] {
  const stacks = new Set<string>();
  let entries: fs.Dirent[] = [];
  try {
    entries = fs.readdirSync(repoPath, { withFileTypes: true });
  } catch {
    return [];
  }

  const names = entries.map((e) => e.name.toLowerCase());
  if (
    names.some((n) => n === 'pyproject.toml' || n === 'requirements.txt' || n === 'setup.py' || n === 'poetry.lock')
  ) {
    stacks.add('Python');
  }
  if (names.some((n) => n.endsWith('.sln') || n.endsWith('.csproj') || n === 'global.json')) {
    stacks.add('C# / .NET');
  }
  if (names.includes('package.json')) {
    stacks.add('TypeScript / Node');
  }
  if (names.includes('go.mod')) stacks.add('Go');
  if (names.includes('cargo.toml')) stacks.add('Rust');
  if (names.includes('pom.xml') || names.includes('build.gradle') || names.includes('build.gradle.kts')) {
    stacks.add('Java / JVM');
  }
  if (names.includes('dockerfile') || names.includes('docker-compose.yml') || names.includes('docker-compose.yaml')) {
    stacks.add('Docker');
  }

  // Shallow scan inside src/ for .csproj or .py if top-level didn't show
  if (stacks.size === 0) {
    for (const entry of entries) {
      if (!entry.isDirectory() || IGNORE_DIRS.has(entry.name)) continue;
      try {
        const sub = fs.readdirSync(path.join(repoPath, entry.name)).map((n) => n.toLowerCase());
        if (sub.some((n) => n.endsWith('.csproj'))) stacks.add('C# / .NET');
        if (sub.some((n) => n.endsWith('.py'))) stacks.add('Python');
      } catch {
        // ignore
      }
    }
  }

  return Array.from(stacks);
}

function runGit(cwd: string, args: string[]): string | null {
  try {
    return execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    }).trim();
  } catch {
    return null;
  }
}

function collectRootDocs(rootPath: string, maxDepth = 3): string[] {
  const results: string[] = [];

  function walk(dir: string, depth: number) {
    if (depth > maxDepth || results.length >= 120) return;
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      if (depth === 0 && entry.name.toLowerCase() === 'repos') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, depth + 1);
      } else {
        const ext = path.extname(entry.name).toLowerCase();
        if (DOC_EXTENSIONS.has(ext)) {
          results.push(path.relative(rootPath, full).replace(/\\/g, '/'));
        }
      }
    }
  }

  walk(rootPath, 0);
  return results.sort();
}

export function scanMonorepoWorkspace(workspacePath: string): WorkspaceScanResult {
  const absRoot = path.resolve(workspacePath);
  const rootDocs = collectRootDocs(absRoot);
  const reposDir = path.join(absRoot, 'repos');
  const reposDirExists = fs.existsSync(reposDir) && fs.statSync(reposDir).isDirectory();

  const repos: WorkspaceRepoInfo[] = [];

  const inspectRepo = (repoPath: string, relPath: string, name: string) => {
    const branch = runGit(repoPath, ['rev-parse', '--abbrev-ref', 'HEAD']) ?? undefined;
    const porcelain = runGit(repoPath, ['status', '--porcelain']) ?? '';
    const changedFiles = porcelain
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 50);

    repos.push({
      name,
      path: repoPath,
      relativePath: relPath,
      stacks: detectStacks(repoPath),
      branch,
      dirtyFilesCount: changedFiles.length,
      changedFiles,
    });
  };

  if (reposDirExists) {
    const entries = fs.readdirSync(reposDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory() || IGNORE_DIRS.has(entry.name)) continue;
      const full = path.join(reposDir, entry.name);
      inspectRepo(full, `repos/${entry.name}`, entry.name);
    }
  } else {
    inspectRepo(absRoot, '.', path.basename(absRoot));
  }

  return {
    workspacePath: absRoot,
    rootDocs,
    reposDirExists,
    repos,
  };
}

export function getWorkspaceGitDiffSummary(workspacePath: string, repoName?: string): {
  repoPath: string;
  branch?: string;
  stat: string;
  untracked: string[];
}[] {
  const absRoot = path.resolve(workspacePath);
  const reposDir = path.join(absRoot, 'repos');
  const targets: string[] = [];

  if (repoName) {
    const candidate = path.join(reposDir, repoName);
    if (fs.existsSync(candidate)) {
      targets.push(candidate);
    } else if (fs.existsSync(path.join(absRoot, repoName))) {
      targets.push(path.join(absRoot, repoName));
    }
  } else if (fs.existsSync(reposDir) && fs.statSync(reposDir).isDirectory()) {
    for (const entry of fs.readdirSync(reposDir, { withFileTypes: true })) {
      if (entry.isDirectory() && !IGNORE_DIRS.has(entry.name)) {
        targets.push(path.join(reposDir, entry.name));
      }
    }
    // Also check root if it's a git repo
    if (fs.existsSync(path.join(absRoot, '.git'))) {
      targets.unshift(absRoot);
    }
  } else {
    targets.push(absRoot);
  }

  const summaries: { repoPath: string; branch?: string; stat: string; untracked: string[] }[] = [];
  for (const dir of targets) {
    const branch = runGit(dir, ['rev-parse', '--abbrev-ref', 'HEAD']) ?? undefined;
    const stat = runGit(dir, ['diff', '--stat']) ?? '';
    const stagedStat = runGit(dir, ['diff', '--cached', '--stat']) ?? '';
    const untrackedRaw = runGit(dir, ['ls-files', '--others', '--exclude-standard']) ?? '';
    const untracked = untrackedRaw.split(/\r?\n/).filter(Boolean).slice(0, 50);
    const combinedStat = [stagedStat && `[staged]\n${stagedStat}`, stat && `[unstaged]\n${stat}`]
      .filter(Boolean)
      .join('\n\n');
    if (combinedStat || untracked.length > 0 || repoName) {
      summaries.push({
        repoPath: dir,
        branch,
        stat: combinedStat || '(no modified tracked files)',
        untracked,
      });
    }
  }

  return summaries;
}
