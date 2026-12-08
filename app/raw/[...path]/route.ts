import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { manifest } from '@/lib/snapshot';

const ROOT = process.cwd();

function sha256(bytes: Buffer): string {
  return createHash('sha256').update(bytes).digest('hex');
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function errorResponse(status: number, code: string, message: string, suggestion: string) {
  return Response.json(
    { error: { code, message, suggestion }, snapshot_id: manifest.snapshot_id },
    { status, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } },
  );
}

export async function GET(_req: Request, { params }: RouteContext<'/raw/[...path]'>) {
  const { path: segments } = await params;
  const rawUrl = `/raw/${segments.join('/')}`;
  const doc = manifest.docs.find((item) => item.raw_url === rawUrl);
  if (!doc) {
    return errorResponse(
      404,
      'wiki.document_not_found',
      'No raw document matches this URL.',
      'Read /knowledge/manifest.json and use a listed raw_url.',
    );
  }

  const rawRoot = path.join(ROOT, 'data', 'raw');
  const relativeRaw = rawUrl.slice('/raw/'.length);
  const absolute = path.join(rawRoot, relativeRaw);
  const relative = path.relative(rawRoot, absolute);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    return errorResponse(
      500,
      'wiki.snapshot_mismatch',
      'The raw file mapping is outside the workspace.',
      'Rebuild the snapshot and redeploy; do not serve this result.',
    );
  }

  let bytes: Buffer;
  try {
    bytes = await fs.readFile(absolute);
  } catch {
    return errorResponse(
      500,
      'wiki.snapshot_mismatch',
      'The raw file recorded in the manifest is missing.',
      'Rebuild the snapshot and redeploy.',
    );
  }

  if (sha256(bytes) !== doc.source.sha256) {
    return errorResponse(
      500,
      'wiki.snapshot_mismatch',
      'The raw file bytes do not match the snapshot digest.',
      'Stop publishing this candidate and rebuild from the pinned commit.',
    );
  }

  const filename = path.basename(doc.raw_url);
  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Content-Length': String(bytes.byteLength),
      'Content-Disposition': `inline; filename="${filename.replace(/["\\]/g, '_')}"`,
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
      'ETag': `"${doc.source.sha256}"`,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Wiki-Snapshot-Id': manifest.snapshot_id,
    },
  });
}
