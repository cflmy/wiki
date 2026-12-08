import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { buildSnapshot } from './lib/snapshot';
import { ROOT, sha256 } from './lib/sources';

try {
  const first = await buildSnapshot({ write: false });
  const second = await buildSnapshot({ write: false });
  if (first.snapshot_id !== second.snapshot_id) {
    throw new Error('snapshot generation is not deterministic');
  }

  // The same frozen source must produce one snapshot identity regardless of
  // which public site origin is used at build/deploy time.
  const previousSite = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://wiki.cflmy.cn';
  const domestic = await buildSnapshot({ write: false });
  if (previousSite === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = previousSite;
  if (domestic.snapshot_id !== first.snapshot_id) {
    throw new Error('snapshot_id depends on the public site origin');
  }
  if (first.docs.length === 0) throw new Error('snapshot has no documents');

  const embedded = JSON.parse(
    await fs.readFile(path.join(ROOT, 'data/snapshot/raw-embedded.json'), 'utf8'),
  ) as Record<string, string>;
  for (const doc of first.docs) {
    const raw = await fs.readFile(path.join(ROOT, doc.raw_file));
    if (sha256(raw) !== doc.source.sha256) {
      throw new Error(`raw bytes do not match source sha256: ${doc.doc_id}`);
    }
    const encoded = embedded[doc.raw_url];
    if (!encoded) throw new Error(`raw file is not embedded: ${doc.doc_id}`);
    if (sha256(Buffer.from(encoded, 'base64')) !== doc.source.sha256) {
      throw new Error(`embedded raw bytes do not match source sha256: ${doc.doc_id}`);
    }
    const content = await fs.readFile(path.join(ROOT, doc.content_path), 'utf8');
    if (!content.startsWith('---\n')) {
      throw new Error(`generated page lacks frontmatter: ${doc.content_path}`);
    }
    const parsed = matter(content);
    if (parsed.data.doc_id !== doc.doc_id) {
      throw new Error(`generated page doc_id mismatch: ${doc.content_path}`);
    }
  }

  console.log(
    `snapshot verified: ${first.snapshot_id} (${first.docs.length} documents, deterministic)`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
