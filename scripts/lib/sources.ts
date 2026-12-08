import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import picomatch from 'picomatch';
import { sanitizeExternalMarkdown, buildFrontmatter } from './markdown';

export const ROOT = process.cwd();
export const IMPORTED_DIR = path.join(ROOT, 'content/imported');
export const RAW_DIR = path.join(ROOT, 'data/raw');
export const IMPORTED_MANIFEST = path.join(ROOT, 'data/imported-manifest.json');
export const SOURCES_LOCK = path.join(ROOT, 'data/snapshot/sources.lock.json');
export const CACHE_DIR = path.join(ROOT, '.cache/sources');

export interface SourceConfig {
  id: string;
  project: string;
  repository: string;
  ref: string;
  mount: string;
  owner: string;
  default_status: string;
  max_file_bytes: number;
  include: string[];
  exclude?: string[];
  doc_ids?: Record<string, string>;
  statuses?: Record<string, string>;
}

export interface SourcesConfig {
  schema: string;
  schema_version: number;
  projects: Array<{ id: string; name: string; description: string; owner: string }>;
  sources: SourceConfig[];
}

export interface ImportedDoc {
  doc_id: string;
  project: string;
  title: string;
  description: string;
  status: string;
  owner: string;
  url: string;
  markdown_url: string;
  raw_url: string;
  canonical_url: string;
  content_path: string;
  raw_file: string;
  source: {
    repository: string;
    commit: string;
    path: string;
    sha256: string;
    url: string;
    extension: string;
  };
}

export interface SourcesLock {
  schema: 'cflmy.wiki.sources-lock';
  schema_version: 1;
  sources: Array<{
    id: string;
    project: string;
    repository: string;
    requested_ref: string;
    commit: string;
    mount: string;
  }>;
}

export function sha256(bytes: Buffer | string): string {
  return createHash('sha256').update(bytes).digest('hex');
}

export function assertInside(base: string, candidate: string): void {
  const relative = path.relative(base, candidate);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(`refusing path outside ${base}: ${candidate}`);
  }
}

export async function loadSourcesConfig(): Promise<SourcesConfig> {
  const raw = await fs.readFile(path.join(ROOT, 'sources.json'), 'utf8');
  const config = JSON.parse(raw) as SourcesConfig;
  if (config.schema !== 'cflmy.wiki.sources' || config.schema_version !== 1) {
    throw new Error('sources.json has an unsupported schema');
  }
  const ids = new Set<string>();
  for (const source of config.sources) {
    if (ids.has(source.id)) throw new Error(`duplicate source id: ${source.id}`);
    ids.add(source.id);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(source.id)) {
      throw new Error(`invalid source id: ${source.id}`);
    }
    if (!/^[a-z0-9][a-z0-9._-]*(\/[a-z0-9][a-z0-9._-]*)+$/.test(source.mount)) {
      throw new Error(`invalid mount: ${source.mount}`);
    }
    if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(source.repository)) {
      throw new Error(`invalid repository: ${source.repository}`);
    }
  }
  return config;
}

export async function loadLock(): Promise<SourcesLock | null> {
  try {
    return JSON.parse(await fs.readFile(SOURCES_LOCK, 'utf8')) as SourcesLock;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

function githubHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'cflmy-wiki-sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

export async function resolveCommit(repository: string, ref: string): Promise<string> {
  if (/^[0-9a-f]{40}$/.test(ref)) return ref;
  const response = await fetch(
    `https://api.github.com/repos/${repository}/commits/${encodeURIComponent(ref)}`,
    { headers: githubHeaders(), signal: AbortSignal.timeout(30000) },
  );
  if (!response.ok) {
    if (response.status === 403 || response.status === 429) {
      const reset = response.headers.get('x-ratelimit-reset');
      throw new Error(
        `GitHub API rate limit for ${repository}. Set GITHUB_TOKEN or reuse --from-lock.` +
          (reset ? ` Reset at ${new Date(Number(reset) * 1000).toISOString()}.` : ''),
      );
    }
    throw new Error(`cannot resolve ${repository}@${ref}: HTTP ${response.status}`);
  }
  const data = (await response.json()) as { sha?: string };
  if (!data.sha || !/^[0-9a-f]{40}$/.test(data.sha)) {
    throw new Error(`invalid commit for ${repository}@${ref}`);
  }
  return data.sha;
}

async function downloadTarball(repository: string, commit: string): Promise<string> {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  const cachePath = path.join(CACHE_DIR, `${repository.replace('/', '-')}-${commit}.tar.gz`);
  try {
    const stat = await fs.stat(cachePath);
    if (stat.size > 0) return cachePath;
  } catch {
    // Download below.
  }

  const url = `https://codeload.github.com/${repository}/tar.gz/${commit}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': 'cflmy-wiki-sync' },
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok || !response.body) {
    throw new Error(`cannot download ${repository}@${commit}: HTTP ${response.status}`);
  }

  const maxBytes = 64 * 1024 * 1024;
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of response.body) {
    const buffer = Buffer.from(chunk);
    total += buffer.byteLength;
    if (total > maxBytes) throw new Error(`archive too large: ${repository}@${commit}`);
    chunks.push(buffer);
  }
  const bytes = Buffer.concat(chunks);
  await fs.writeFile(cachePath, bytes);
  return cachePath;
}

function isMarkdownPath(filePath: string): boolean {
  return /\.mdx?$/i.test(filePath);
}

function extensionOf(filePath: string): string {
  return filePath.toLowerCase().endsWith('.mq.md') ? 'mq.md' : 'md';
}

function fallbackDocId(mount: string, sourcePath: string): string {
  const withoutExtension = sourcePath.replace(/\.mdx?$/i, '');
  const segments = withoutExtension.split('/').map((segment) => {
    const slug = segment
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return slug || 'untitled';
  });
  if (segments.at(-1) === 'readme') segments[segments.length - 1] = 'readme';
  return `${mount}/${segments.join('/')}`;
}

const folderTitles: Record<string, string> = {
  marqdo: 'Marqdo',
  core: 'Marqdo Core',
  cli: 'Marqdo CLI',
  app: 'Marqdo App',
  adr: 'ADR',
  spec: '规范',
  architecture: '架构',
  developers: '开发者',
  migration: '迁移',
};

async function extractSelected(
  repository: string,
  commit: string,
  source: SourceConfig,
): Promise<Array<{ path: string; bytes: Buffer }>> {
  const archive = await downloadTarball(repository, commit);
  const temp = await fs.mkdtemp(path.join(CACHE_DIR, 'extract-'));
  try {
    const result = spawnSync('tar', ['-xzf', archive, '-C', temp], {
      encoding: 'utf8',
      maxBuffer: 8 * 1024 * 1024,
    });
    if (result.status !== 0) {
      throw new Error(`tar failed for ${repository}@${commit}: ${result.stderr}`);
    }

    const entries = await fs.readdir(temp, { withFileTypes: true });
    const root = entries.find((entry) => entry.isDirectory());
    if (!root) throw new Error(`archive has no root directory: ${repository}@${commit}`);
    const rootDir = path.join(temp, root.name);

    const include = source.include.map((pattern) => picomatch(pattern, { dot: false }));
    const exclude = (source.exclude ?? []).map((pattern) => picomatch(pattern, { dot: false }));
    const files: string[] = [];

    const walk = async (directory: string) => {
      for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
        const absolute = path.join(directory, entry.name);
        const relative = path.relative(rootDir, absolute).split(path.sep).join('/');
        if (entry.isSymbolicLink()) continue;
        if (entry.isDirectory()) {
          await walk(absolute);
          continue;
        }
        if (!entry.isFile() || !isMarkdownPath(relative)) continue;
        if (include.some((match) => match(relative)) && !exclude.some((match) => match(relative))) {
          files.push(relative);
        }
      }
    };
    await walk(rootDir);

    return await Promise.all(
      files.sort().map(async (relative) => {
        const absolute = path.join(rootDir, relative);
        assertInside(rootDir, absolute);
        const stat = await fs.lstat(absolute);
        if (!stat.isFile()) throw new Error(`not a regular file: ${relative}`);
        if (stat.size > source.max_file_bytes) {
          throw new Error(
            `${relative} is ${stat.size} bytes, above max_file_bytes=${source.max_file_bytes}`,
          );
        }
        return { path: relative, bytes: await fs.readFile(absolute) };
      }),
    );
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
}

async function writeFolderTitles(docs: ImportedDoc[]): Promise<void> {
  const directories = new Set<string>();
  for (const doc of docs) {
    const segments = doc.doc_id.split('/');
    segments.pop();
    for (let index = 1; index <= segments.length; index += 1) {
      directories.add(segments.slice(0, index).join('/'));
    }
  }
  for (const directory of [...directories].sort()) {
    const title = folderTitles[directory.split('/').at(-1) ?? ''] ?? undefined;
    if (!title) continue;
    const target = path.join(IMPORTED_DIR, directory, 'meta.json');
    assertInside(IMPORTED_DIR, target);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, `${JSON.stringify({ title }, null, 2)}\n`);
  }
}

export async function syncSources(options: { fromLock?: boolean }): Promise<ImportedDoc[]> {
  const config = await loadSourcesConfig();
  const previousLock = await loadLock();
  const lockById = new Map((previousLock?.sources ?? []).map((entry) => [entry.id, entry]));

  const resolved: Array<{
    source: SourceConfig;
    commit: string;
  }> = [];

  for (const source of config.sources) {
    let commit: string | undefined;
    if (options.fromLock) {
      const locked = lockById.get(source.id);
      if (
        !locked ||
        locked.repository !== source.repository ||
        locked.requested_ref !== source.ref
      ) {
        throw new Error(
          `no matching lock entry for ${source.id}; run \`pnpm sync\` before using --from-lock`,
        );
      }
      commit = locked.commit;
    } else {
      commit = await resolveCommit(source.repository, source.ref);
    }
    if (!commit || !/^[0-9a-f]{40}$/.test(commit)) {
      throw new Error(`invalid commit for ${source.id}`);
    }
    resolved.push({ source, commit });
  }

  const rawDocs: Array<{
    source: SourceConfig;
    commit: string;
    path: string;
    bytes: Buffer;
    docId: string;
    status: string;
    title: string;
    description: string;
    markdown: string;
  }> = [];

  for (const { source, commit } of resolved) {
    const files = await extractSelected(source.repository, commit, source);
    if (files.length === 0) {
      throw new Error(`source ${source.id} matched no Markdown files`);
    }
    const docIdByPath = new Map<string, string>();
    for (const file of files) {
      const docId =
        source.doc_ids?.[file.path] ?? fallbackDocId(source.mount, file.path);
      if (!docId.startsWith(`${source.mount}/`)) {
        throw new Error(
          `doc_id ${docId} for ${source.id}/${file.path} must start with ${source.mount}/`,
        );
      }
      docIdByPath.set(file.path, docId);
    }

    for (const file of files) {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(file.bytes);
      if (text.includes('\u0000')) throw new Error(`binary content: ${source.id}/${file.path}`);
      const docId = docIdByPath.get(file.path)!;
      const status = source.statuses?.[file.path] ?? source.default_status;
      const sanitized = sanitizeExternalMarkdown({
        raw: text,
        repository: source.repository,
        commit,
        sourcePath: file.path,
        docIdByPath,
      });
      rawDocs.push({
        source,
        commit,
        path: file.path,
        bytes: file.bytes,
        docId,
        status,
        title: sanitized.title,
        description: sanitized.description,
        markdown: sanitized.markdown,
      });
    }
  }

  const seen = new Set<string>();
  for (const doc of rawDocs) {
    if (seen.has(doc.docId)) throw new Error(`duplicate doc_id: ${doc.docId}`);
    seen.add(doc.docId);
  }

  await fs.rm(IMPORTED_DIR, { recursive: true, force: true });
  await fs.rm(RAW_DIR, { recursive: true, force: true });
  await fs.mkdir(IMPORTED_DIR, { recursive: true });
  await fs.mkdir(RAW_DIR, { recursive: true });

  const docs: ImportedDoc[] = [];
  for (const doc of rawDocs.sort((left, right) => left.docId.localeCompare(right.docId))) {
    const docSha = sha256(doc.bytes);
    const extension = extensionOf(doc.path);
    const contentPath = path.join(IMPORTED_DIR, `${doc.docId}.mdx`);
    const rawFile = path.join(RAW_DIR, `${doc.docId}.${extension}`);
    assertInside(IMPORTED_DIR, contentPath);
    assertInside(RAW_DIR, rawFile);

    const frontmatter = buildFrontmatter({
      title: doc.title,
      description: doc.description,
      doc_id: doc.docId,
      project: doc.source.project,
      status: doc.status,
      owner: doc.source.owner,
      canonical_url: `${(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://wiki.cflmy.com').replace(/\/+$/, '')}/docs/${doc.docId}`,
    });
    await fs.mkdir(path.dirname(contentPath), { recursive: true });
    await fs.writeFile(contentPath, `${frontmatter}${doc.markdown}`);
    await fs.mkdir(path.dirname(rawFile), { recursive: true });
    await fs.writeFile(rawFile, doc.bytes);

    docs.push({
      doc_id: doc.docId,
      project: doc.source.project,
      title: doc.title,
      description: doc.description,
      status: doc.status,
      owner: doc.source.owner,
      url: `/docs/${doc.docId}`,
      markdown_url: `/docs/${doc.docId}.md`,
      raw_url: `/raw/${doc.docId}.${extension}`,
      canonical_url: `${(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://wiki.cflmy.com').replace(/\/+$/, '')}/docs/${doc.docId}`,
      content_path: path.relative(ROOT, contentPath).split(path.sep).join('/'),
      raw_file: path.relative(ROOT, rawFile).split(path.sep).join('/'),
      source: {
        repository: doc.source.repository,
        commit: doc.commit,
        path: doc.path,
        sha256: docSha,
        url: `https://github.com/${doc.source.repository}/blob/${doc.commit}/${doc.path}`,
        extension,
      },
    });
  }

  await writeFolderTitles(docs);
  await fs.writeFile(IMPORTED_MANIFEST, `${JSON.stringify(docs, null, 2)}\n`);

  const lock: SourcesLock = {
    schema: 'cflmy.wiki.sources-lock',
    schema_version: 1,
    sources: resolved.map(({ source, commit }) => ({
      id: source.id,
      project: source.project,
      repository: source.repository,
      requested_ref: source.ref,
      commit,
      mount: source.mount,
    })),
  };
  await fs.writeFile(SOURCES_LOCK, `${JSON.stringify(lock, null, 2)}\n`);

  return docs;
}
