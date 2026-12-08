import manifestJson from '@/data/snapshot/manifest.json';
import { docStatuses, type DocStatus } from '@/lib/schema';

export interface DocSource {
  repository: string;
  commit: string;
  path: string;
  sha256: string;
  url: string | null;
  /** Original external extension, including compound `.mq.md`. */
  extension: string;
}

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
  source: DocSource;
  supersedes?: string;
  superseded_by?: string;
  applicability?: string;
  /** Server-side mapping, never exposed by `/knowledge/manifest.json`. */
  content_path: string;
  raw_file: string;
}

export interface SnapshotSource {
  id: string;
  project: string;
  repository: string;
  requested_ref: string;
  commit: string;
  mount: string;
}

export interface SnapshotProject {
  id: string;
  name: string;
  description: string;
  owner: string;
  docs: number;
}

export interface SnapshotManifest {
  schema: 'cflmy.wiki.snapshot';
  schema_version: 1;
  snapshot_id: string;
  generated_at: string;
  generator: string;
  projects: SnapshotProject[];
  sources: SnapshotSource[];
  docs: SnapshotDoc[];
  limits: {
    full_llms_bytes: number;
    project_llms_bytes: number;
    mcp_page_bytes: number;
    mcp_search_limit: number;
    mcp_page_list_limit: number;
  };
  visibility: {
    default_statuses: DocStatus[];
  };
}

export const manifest = manifestJson as SnapshotManifest;

const byDocId = new Map(manifest.docs.map((doc) => [doc.doc_id, doc]));
const byUrl = new Map(
  manifest.docs.map((doc) => [normalizePathname(doc.url), doc] as const),
);

export function normalizePathname(url: string): string {
  let pathname = url;
  try {
    if (/^https?:\/\//.test(url)) pathname = new URL(url).pathname;
  } catch {
    // Keep the original value; the manifest is the source of truth.
  }
  pathname = pathname.split(/[?#]/, 1)[0] ?? pathname;
  pathname = pathname.replace(/\.md$/, '');
  return pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
}

export function getSnapshotId(): string {
  return manifest.snapshot_id;
}

export function getDocByDocId(docId: string): SnapshotDoc | undefined {
  return byDocId.get(docId);
}

export function getDocByUrl(url: string): SnapshotDoc | undefined {
  return byUrl.get(normalizePathname(url));
}

export function getDocs(): readonly SnapshotDoc[] {
  return manifest.docs;
}

export function getProjects(): SnapshotProject[] {
  return manifest.projects;
}

export function isKnownProject(project: string): boolean {
  return manifest.projects.some((item) => item.id === project);
}

export function isKnownStatus(status: string): status is DocStatus {
  return (docStatuses as readonly string[]).includes(status);
}

export function getPublicManifest() {
  return {
    schema: manifest.schema,
    schema_version: manifest.schema_version,
    snapshot_id: manifest.snapshot_id,
    generated_at: manifest.generated_at,
    generator: manifest.generator,
    projects: manifest.projects,
    sources: manifest.sources,
    docs: manifest.docs.map((doc) => ({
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
      ...(doc.supersedes ? { supersedes: doc.supersedes } : {}),
      ...(doc.superseded_by ? { superseded_by: doc.superseded_by } : {}),
      ...(doc.applicability ? { applicability: doc.applicability } : {}),
    })),
    limits: manifest.limits,
    visibility: manifest.visibility,
  };
}

export type PublicManifest = ReturnType<typeof getPublicManifest>;
