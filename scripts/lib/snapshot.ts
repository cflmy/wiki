import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { asMarkdownPath } from '../../lib/document-path';
import { defaultVisibleStatuses, docIdSchema, docStatuses, type DocStatus } from '../../lib/schema';
import { PRIMARY_SITE_URL } from '../../lib/site';
import {
  IMPORTED_MANIFEST,
  ROOT,
  assertInside,
  loadSourcesConfig,
  loadLock,
  sha256,
  type ImportedDoc,
  type SourcesLock,
} from './sources';

export interface SnapshotDoc {
  doc_id: string;
  project: string;
  title: string;
  description: string;
  status: DocStatus;
  owner: string;
  url: string;
  markdown_url: string;
  raw_url: string;
  canonical_url: string;
  source: {
    repository: string;
    commit: string;
    path: string;
    sha256: string;
    url: string | null;
    extension: string;
  };
  content_path: string;
  raw_file: string;
}

export interface Snapshot {
  schema: 'cflmy.wiki.snapshot';
  schema_version: 1;
  snapshot_id: string;
  generated_at: string;
  generator: string;
  projects: Array<{ id: string; name: string; description: string; owner: string; docs: number }>;
  sources: SourcesLock['sources'];
  docs: SnapshotDoc[];
  limits: {
    full_llms_bytes: number;
    project_llms_bytes: number;
    mcp_page_bytes: number;
    mcp_search_limit: number;
    mcp_page_list_limit: number;
  };
  visibility: { default_statuses: DocStatus[] };
}

const LIMITS: Snapshot['limits'] = {
  full_llms_bytes: 8 * 1024 * 1024,
  project_llms_bytes: 2 * 1024 * 1024,
  mcp_page_bytes: 64 * 1024,
  mcp_search_limit: 20,
  mcp_page_list_limit: 100,
};

const LOCAL_DIR = path.join(ROOT, 'content/local');

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => left.localeCompare(right));
    return `{${entries
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function localUrl(filePath: string): string {
  const relative = path.relative(LOCAL_DIR, filePath).split(path.sep).join('/');
  const withoutExtension = asMarkdownPath(relative).replace(/\.mdx?$/i, '');
  const segments = withoutExtension.split('/');
  if (segments.at(-1) === 'index') segments.pop();
  return segments.length === 0 ? '/docs' : `/docs/${segments.join('/')}`;
}

function localRawExtension(filePath: string): string {
  return filePath.toLowerCase().match(/\.(mq\.md|mdx?)$/)?.[1] ?? 'md';
}

async function walk(directory: string): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const absolute = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      files.push(...(await walk(absolute)));
    } else if (entry.isFile() && /\.mdx?$/i.test(entry.name)) {
      files.push(absolute);
    }
  }
  return files.sort();
}

function localCommit(): string {
  return (
    process.env.GITHUB_SHA ??
    process.env.VERCEL_GIT_COMMIT_SHA ??
    process.env.WIKI_GIT_COMMIT ??
    'local'
  );
}

async function loadLocalDocs(write: boolean): Promise<SnapshotDoc[]> {
  const files = await walk(LOCAL_DIR);
  const commit = localCommit();
  const docs: SnapshotDoc[] = [];

  for (const file of files) {
    const bytes = await fs.readFile(file);
    const parsed = matter(bytes.toString('utf8'));
    const data = parsed.data as Record<string, unknown>;

    const docId = String(data.doc_id ?? '');
    if (!docIdSchema.safeParse(docId).success) {
      throw new Error(`invalid doc_id in ${path.relative(ROOT, file)}: ${JSON.stringify(docId)}`);
    }
    if (!(docStatuses as readonly string[]).includes(String(data.status))) {
      throw new Error(`invalid status in ${path.relative(ROOT, file)}: ${String(data.status)}`);
    }
    for (const field of ['project', 'owner'] as const) {
      if (typeof data[field] !== 'string' || !data[field]) {
        throw new Error(`missing ${field} in ${path.relative(ROOT, file)}`);
      }
    }
    if (typeof data.title !== 'string' || !data.title.trim()) {
      throw new Error(`missing title in ${path.relative(ROOT, file)}`);
    }

    const url = localUrl(file);
    const extension = localRawExtension(file);
    const relative = path.relative(ROOT, file).split(path.sep).join('/');
    const rawFile = path.join(ROOT, 'data/raw', `${docId}.${extension}`);
    if (write) {
      await fs.mkdir(path.dirname(rawFile), { recursive: true });
      await fs.writeFile(rawFile, bytes);
    }
    docs.push({
      doc_id: docId,
      project: String(data.project),
      title: String(data.title),
      description: String(data.description ?? ''),
      status: String(data.status) as DocStatus,
      owner: String(data.owner),
      url,
      markdown_url: `${url}.md`,
      raw_url: `/raw/${docId}.${extension}`,
      canonical_url: `${PRIMARY_SITE_URL}${url}`,
      content_path: relative,
      raw_file: path.relative(ROOT, rawFile).split(path.sep).join('/'),
      source: {
        repository: 'cflmy/wiki',
        commit,
        path: relative,
        sha256: sha256(bytes),
        url:
          commit === 'local'
            ? null
            : `https://github.com/cflmy/wiki/blob/${commit}/${relative}`,
        extension,
      },
    });
  }

  return docs;
}

async function loadImportedDocs(): Promise<ImportedDoc[]> {
  try {
    return JSON.parse(await fs.readFile(IMPORTED_MANIFEST, 'utf8')) as ImportedDoc[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
}

export async function buildSnapshot(options: { write?: boolean } = {}): Promise<Snapshot> {
  const write = options.write !== false;
  const config = await loadSourcesConfig();
  const [localDocs, importedDocs, lock] = await Promise.all([
    loadLocalDocs(write),
    loadImportedDocs(),
    loadLock(),
  ]);

  const docs: SnapshotDoc[] = [
    ...localDocs,
    ...importedDocs.map((doc) => ({
      doc_id: doc.doc_id,
      project: doc.project,
      title: doc.title,
      description: doc.description,
      status: doc.status as DocStatus,
      owner: doc.owner,
      url: doc.url,
      markdown_url: doc.markdown_url,
      raw_url: doc.raw_url,
      canonical_url: doc.canonical_url,
      content_path: doc.content_path,
      raw_file: doc.raw_file,
      source: doc.source,
    })),
  ].sort((left, right) => left.doc_id.localeCompare(right.doc_id));

  const seenIds = new Set<string>();
  const seenUrls = new Set<string>();
  for (const doc of docs) {
    if (seenIds.has(doc.doc_id)) throw new Error(`duplicate doc_id: ${doc.doc_id}`);
    seenIds.add(doc.doc_id);
    if (seenUrls.has(doc.url)) throw new Error(`duplicate canonical URL: ${doc.url}`);
    seenUrls.add(doc.url);
    if (!doc.raw_url.startsWith('/raw/')) throw new Error(`invalid raw_url: ${doc.raw_url}`);
  }

  const projectCounts = new Map<string, number>();
  for (const doc of docs) {
    projectCounts.set(doc.project, (projectCounts.get(doc.project) ?? 0) + 1);
  }
  const projects = config.projects
    .filter((project) => (projectCounts.get(project.id) ?? 0) > 0)
    .map((project) => ({ ...project, docs: projectCounts.get(project.id) ?? 0 }));

  for (const project of projectCounts.keys()) {
    if (!config.projects.some((item) => item.id === project)) {
      throw new Error(`docs reference unknown project: ${project}`);
    }
  }

  const sources = lock?.sources ?? [];
  for (const source of sources) {
    if (!importedDocs.some((doc) => doc.source.repository === source.repository)) {
      throw new Error(`locked source ${source.id} produced no imported docs`);
    }
  }

  const contentHashes = await Promise.all(
    docs.map(async (doc) => sha256(await fs.readFile(path.join(ROOT, doc.content_path)))),
  );

  const hashInput = {
    schema: 'cflmy.wiki.snapshot',
    schema_version: 1,
    generator: 'scripts/build-snapshot.ts',
    projects,
    sources,
    docs: docs.map((doc, index) => ({
      doc_id: doc.doc_id,
      project: doc.project,
      title: doc.title,
      description: doc.description,
      status: doc.status,
      owner: doc.owner,
      url: doc.url,
      markdown_url: doc.markdown_url,
      raw_url: doc.raw_url,
      canonical_url: doc.canonical_url,
      source: doc.source,
      content_sha256: contentHashes[index],
    })),
    limits: LIMITS,
    visibility: { default_statuses: [...defaultVisibleStatuses] },
  };

  const snapshotId = sha256(stableStringify(hashInput));
  const manifestPath = path.join(ROOT, 'data/snapshot/manifest.json');

  // Keep a previous generated_at when the knowledge identity is unchanged.
  // Deployment time must not create a new manifest on every local build.
  let generatedAt = new Date().toISOString();
  try {
    const previous = JSON.parse(await fs.readFile(manifestPath, 'utf8')) as {
      snapshot_id?: string;
      generated_at?: string;
    };
    if (
      previous.snapshot_id === snapshotId &&
      typeof previous.generated_at === 'string'
    ) {
      generatedAt = previous.generated_at;
    }
  } catch {
    // No previous manifest; use the current time.
  }

  const snapshot: Snapshot = {
    schema: 'cflmy.wiki.snapshot',
    schema_version: 1,
    snapshot_id: snapshotId,
    generated_at: generatedAt,
    generator: 'scripts/build-snapshot.ts',
    projects,
    sources,
    docs,
    limits: LIMITS,
    visibility: { default_statuses: [...defaultVisibleStatuses] },
  };

  if (write) {
    const rawEmbeddedPath = path.join(ROOT, 'data/snapshot/raw-embedded.json');
    assertInside(ROOT, manifestPath);
    assertInside(ROOT, rawEmbeddedPath);
    const rawEmbedded: Record<string, string> = {};
    for (const doc of docs) {
      rawEmbedded[doc.raw_url] = (await fs.readFile(path.join(ROOT, doc.raw_file))).toString(
        'base64',
      );
    }
    await fs.writeFile(
      manifestPath,
      `${JSON.stringify(snapshot, null, 2)}\n`,
    );
    await fs.writeFile(rawEmbeddedPath, `${JSON.stringify(rawEmbedded)}\n`);
  }

  return snapshot;
}
