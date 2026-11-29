import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { DiffCoverageFile, DiffCoverageReport, ReviewCard } from './types.js';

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

function normalizeRelPath(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '').trim();
}

const NESTED_REPO_CONTAINERS = ['repos', 'services', 'packages', 'apps'];

function collectGitTargets(absRoot: string): { dir: string; prefix: string; repoName: string }[] {
  const targets: { dir: string; prefix: string; repoName: string }[] = [];
  const seen = new Set<string>();

  if (fs.existsSync(path.join(absRoot, '.git'))) {
    targets.push({ dir: absRoot, prefix: '', repoName: path.basename(absRoot) });
    seen.add(absRoot.toLowerCase());
  }

  for (const container of NESTED_REPO_CONTAINERS) {
    const containerDir = path.join(absRoot, container);
    if (!fs.existsSync(containerDir) || !fs.statSync(containerDir).isDirectory()) continue;
    for (const entry of fs.readdirSync(containerDir, { withFileTypes: true })) {
      if (!entry.isDirectory() || IGNORE_DIRS.has(entry.name)) continue;
      const subDir = path.join(containerDir, entry.name);
      if (fs.existsSync(path.join(subDir, '.git')) && !seen.has(subDir.toLowerCase())) {
        seen.add(subDir.toLowerCase());
        targets.push({
          dir: subDir,
          prefix: `${container}/${entry.name}/`,
          repoName: `${container}/${entry.name}`,
        });
      }
    }
  }

  return targets;
}

export function computeGitDiffCoverage(
  workspacePath: string | undefined,
  reviewCards: ReviewCard[]
): DiffCoverageReport {
  if (!workspacePath || !fs.existsSync(workspacePath)) {
    return {
      workspacePath: workspacePath || '',
      available: false,
      reason: 'Workspace path is not set or does not exist on this machine.',
      totalChangedFiles: 0,
      coveredCount: 0,
      uncoveredCount: 0,
      coveragePct: 100,
      files: [],
    };
  }

  const absRoot = path.resolve(workspacePath);
  const targets = collectGitTargets(absRoot);
  if (targets.length === 0) {
    return {
      workspacePath: absRoot,
      available: false,
      reason: 'No git repositories found in the workspace directory.',
      totalChangedFiles: 0,
      coveredCount: 0,
      uncoveredCount: 0,
      coveragePct: 100,
      files: [],
    };
  }

  // Index all file paths mentioned across reviewCards (both diffs and codeRefs)
  const cardPaths: { cardId: string; norm: string }[] = [];
  for (const card of reviewCards) {
    const rawPaths = [
      ...card.diffs.map((d) => d.filePath),
      ...card.codeRefs.map((r) => r.path),
    ];
    for (const rp of rawPaths) {
      let norm = normalizeRelPath(rp);
      const absRootNorm = normalizeRelPath(absRoot).toLowerCase();
      if (norm.toLowerCase().startsWith(absRootNorm + '/')) {
        norm = norm.slice(absRootNorm.length + 1);
      }
      if (norm) cardPaths.push({ cardId: card.id, norm: norm.toLowerCase() });
    }
  }

  const filesMap = new Map<string, DiffCoverageFile>();

  for (const target of targets) {
    // Parse numstat (staged + unstaged against HEAD, fallback to diff against index if no HEAD)
    const numstatRaw =
      runGit(target.dir, ['diff', '--numstat', 'HEAD']) ??
      runGit(target.dir, ['diff', '--numstat']) ??
      '';
    const statByRel = new Map<string, { add: number; del: number }>();
    for (const line of numstatRaw.split(/\r?\n/)) {
      const parts = line.split('\t');
      if (parts.length >= 3) {
        const add = Number(parts[0]) || 0;
        const del = Number(parts[1]) || 0;
        const fileRel = normalizeRelPath(parts[2]);
        statByRel.set(fileRel, { add, del });
      }
    }

    const porcelain = runGit(target.dir, ['status', '--porcelain=v1', '-uall']) ?? '';
    for (const line of porcelain.split(/\r?\n/)) {
      if (!line.trim()) continue;
      const status = line.slice(0, 2).trim() || 'M';
      let rawFile = line.slice(3).trim();
      if (rawFile.includes(' -> ')) {
        rawFile = rawFile.split(' -> ').pop()!.trim();
      }
      rawFile = rawFile.replace(/^"|"$/g, '');
      const relInRepo = normalizeRelPath(rawFile);
      const fullRel = normalizeRelPath(`${target.prefix}${relInRepo}`);
      if (!fullRel || filesMap.has(fullRel)) continue;

      const lowerFull = fullRel.toLowerCase();
      const lowerRepoRel = relInRepo.toLowerCase();
      const matchedCardIds = Array.from(
        new Set(
          cardPaths
            .filter(
              (cp) =>
                cp.norm === lowerFull ||
                cp.norm === lowerRepoRel ||
                lowerFull.endsWith('/' + cp.norm) ||
                cp.norm.endsWith('/' + lowerFull)
            )
            .map((cp) => cp.cardId)
        )
      );

      const counts = statByRel.get(relInRepo) || { add: 0, del: 0 };
      filesMap.set(fullRel, {
        path: fullRel,
        repo: target.repoName,
        status,
        additions: counts.add,
        deletions: counts.del,
        covered: matchedCardIds.length > 0,
        cardIds: matchedCardIds,
      });
    }
  }

  const files = Array.from(filesMap.values()).sort((a, b) => {
    if (a.covered !== b.covered) return a.covered ? 1 : -1;
    return a.path.localeCompare(b.path);
  });
  const coveredCount = files.filter((f) => f.covered).length;
  const totalChangedFiles = files.length;
  const uncoveredCount = totalChangedFiles - coveredCount;
  const coveragePct =
    totalChangedFiles === 0 ? 100 : Math.round((coveredCount / totalChangedFiles) * 100);

  return {
    workspacePath: absRoot,
    available: true,
    totalChangedFiles,
    coveredCount,
    uncoveredCount,
    coveragePct,
    files,
  };
}

export function getRealFileGitDiff(
  workspacePath: string,
  relativeFilePath: string
): { filePath: string; diff: string; isUntracked?: boolean } {
  const absRoot = path.resolve(workspacePath);
  const cleanRel = normalizeRelPath(relativeFilePath);
  const absFile = path.resolve(absRoot, cleanRel);

  // Path traversal guard
  if (!absFile.toLowerCase().startsWith(absRoot.toLowerCase())) {
    throw new Error('File path must reside inside the workspace root');
  }

  // Find containing git repo (could be /repos/<name> or root)
  const targets = collectGitTargets(absRoot).sort((a, b) => b.dir.length - a.dir.length);
  const repo = targets.find((t) =>
    absFile.toLowerCase().startsWith(path.resolve(t.dir).toLowerCase())
  );

  if (repo) {
    const relToRepo = path.relative(repo.dir, absFile).replace(/\\/g, '/');
    const gitDiff =
      runGit(repo.dir, ['diff', 'HEAD', '--', relToRepo]) ||
      runGit(repo.dir, ['diff', '--cached', '--', relToRepo]) ||
      runGit(repo.dir, ['diff', '--', relToRepo]);
    if (gitDiff && gitDiff.trim()) {
      const clipped = gitDiff.length > 24000 ? `${gitDiff.slice(0, 24000)}\n... (diff truncated)` : gitDiff;
      return { filePath: cleanRel, diff: clipped };
    }
  }

  // Untracked / new file preview
  if (fs.existsSync(absFile) && fs.statSync(absFile).isFile()) {
    const content = fs.readFileSync(absFile, 'utf8');
    const lines = content.split(/\r?\n/).slice(0, 180);
    const formatted = lines.map((l) => `+ ${l}`).join('\n');
    const suffix = content.split(/\r?\n/).length > 180 ? '\n... (file preview truncated at 180 lines)' : '';
    return { filePath: cleanRel, diff: formatted + suffix, isUntracked: true };
  }

  return { filePath: cleanRel, diff: '(No diff available for this file)' };
}
