import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { toMarkdown } from 'mdast-util-to-markdown';
import type { Nodes } from 'mdast';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import { unified } from 'unified';
import { PRIMARY_SITE_URL } from '../lib/site';
import { buildSnapshot, type SnapshotDoc } from './lib/snapshot';
import { ROOT, assertInside } from './lib/sources';

const markdown = unified().use(remarkParse).use(remarkGfm);
const posix = path.posix;

function knowledgePath(doc: SnapshotDoc): string {
  return doc.content_path.replace(/^content\/(local|imported)\//, '').replace(/\.mdx$/i, '.md');
}

function rewriteLinks(source: string, resolve: (url: string) => string): string {
  const edits: Array<{ start: number; end: number; value: string }> = [];
  function visit(node: Nodes) {
    if (node.type === 'link' || node.type === 'definition' || node.type === 'image') {
      const start = node.position?.start.offset;
      const end = node.position?.end.offset;
      const url = resolve(node.url);
      if (start !== undefined && end !== undefined && url !== node.url) {
        edits.push({ start, end, value: toMarkdown({ ...node, url }).trimEnd() });
        return;
      }
    }
    if ('children' in node) node.children.forEach(visit);
  }
  visit(markdown.parse(source));
  for (const { start, end, value } of edits.reverse()) {
    source = source.slice(0, start) + value + source.slice(end);
  }
  return source;
}

interface KnowledgeResult {
  success: boolean;
  snapshot_digest: string;
  tool_version: string;
  payload: { documents: number; database?: string; warnings: number };
}

async function runKnowledge(command: 'compile' | 'check', directory: string): Promise<KnowledgeResult> {
  const reportPath = path.join(directory, '.marqdo', `wiki-${command}.json`);
  const output = await fs.open(reportPath, 'w');
  try {
    const result = spawnSync('marqdo', ['knowledge', command, directory, '--json'], {
      stdio: ['ignore', output.fd, 'inherit'],
    });
    if (result.error || result.status !== 0) {
      const details = result.error?.message ?? `exit ${result.status ?? result.signal}`;
      throw new Error(`marqdo knowledge ${command} failed: ${details}`, { cause: result.error });
    }
  } finally {
    await output.close();
  }
  const report = JSON.parse(await fs.readFile(reportPath, 'utf8')) as KnowledgeResult;
  if (!report.success) throw new Error(`marqdo knowledge ${command} reported failure`);
  return report;
}

async function main() {
  const snapshot = await buildSnapshot({ write: false });
  const cache = path.join(ROOT, '.cache/wiki-knowledge');
  await fs.mkdir(cache, { recursive: true });
  const directory = await fs.mkdtemp(path.join(cache, `${snapshot.snapshot_id.slice(0, 12)}-`));
  const byUrl = new Map(snapshot.docs.map((doc) => [doc.url, doc]));
  const byPath = new Map(snapshot.docs.map((doc) => [knowledgePath(doc), doc]));
  const sourceKey = (doc: SnapshotDoc, file: string) => `${doc.source.repository}@${doc.source.commit}:${file}`;
  const bySource = new Map(snapshot.docs.map((doc) => [sourceKey(doc, doc.source.path), doc]));

  try {
    for (const doc of snapshot.docs) {
      const relative = knowledgePath(doc);
      const destination = path.join(directory, relative);
      assertInside(directory, destination);
      const source = await fs.readFile(path.join(ROOT, doc.content_path), 'utf8');
      const content = rewriteLinks(source, (url) => {
        const siteLink = url.startsWith(`${PRIMARY_SITE_URL}/`) ? url.slice(PRIMARY_SITE_URL.length) : url;
        const target = siteLink.split(/[?#]/, 1)[0];
        if (!target || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(target)) return url;
        const suffix = siteLink.slice(target.length);
        const anchor = /#.*$/.exec(suffix)?.[0] ?? '';
        let linked: SnapshotDoc | undefined;
        if (target.startsWith('/')) {
          linked = byUrl.get(target) ?? byUrl.get(target.replace(/\.md$/, '').replace(/\/$/, ''));
          if (!linked) return `${PRIMARY_SITE_URL}${siteLink}`;
        } else if (doc.content_path.startsWith('content/imported/')) {
          const sourcePath = posix.join(posix.dirname(doc.source.path), target);
          linked = bySource.get(sourceKey(doc, sourcePath));
          if (!linked) return `https://github.com/${doc.source.repository}/blob/${doc.source.commit}/${sourcePath}${suffix}`;
        } else {
          const localPath = posix.join(posix.dirname(relative), target).replace(/\.mdx$/i, '.md');
          linked = byPath.get(localPath);
          if (!linked) return url;
        }
        // Published anchor slugs for imported MDX belong to the web renderer.
        if (anchor && linked.content_path.startsWith('content/imported/')) {
          return `${linked.canonical_url}${suffix}`;
        }
        return `${posix.relative(posix.dirname(relative), knowledgePath(linked))}${anchor}`;
      });
      await fs.mkdir(path.dirname(destination), { recursive: true });
      await fs.writeFile(destination, content);
    }

    if ((await buildSnapshot({ write: false })).snapshot_id !== snapshot.snapshot_id) {
      throw new Error('Wiki documents changed during staging. Run the compilation again.');
    }
    await fs.copyFile(path.join(ROOT, 'content/local/marqdo.yaml'), path.join(directory, 'marqdo.yaml'));
    await fs.mkdir(path.join(directory, '.marqdo'));
    const compiled = await runKnowledge('compile', directory);
    const checked = await runKnowledge('check', directory);
    if (compiled.payload.documents !== snapshot.docs.length || checked.payload.database !== 'current' ||
      checked.snapshot_digest !== compiled.snapshot_digest) {
      throw new Error('Marqdo Knowledge does not match the staged Wiki snapshot');
    }
    console.log(JSON.stringify({
      wiki_snapshot_id: snapshot.snapshot_id,
      knowledge_snapshot_digest: compiled.snapshot_digest,
      knowledge_tool_version: compiled.tool_version,
      documents: compiled.payload.documents,
      warnings: compiled.payload.warnings,
      root: path.relative(ROOT, directory),
    }, null, 2));
  } catch (error) {
    await fs.rm(directory, { recursive: true, force: true });
    throw error;
  }
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
