import rawEmbedded from '@/data/snapshot/raw-embedded.json';
import { manifest } from '@/lib/snapshot';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type EmbeddedRaw = Record<string, string>;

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

  const encoded = (rawEmbedded as EmbeddedRaw)[rawUrl];
  if (!encoded) {
    return errorResponse(
      500,
      'wiki.snapshot_mismatch',
      'The raw file recorded in the manifest is missing from the server bundle.',
      'Rebuild the snapshot and redeploy; do not serve this result.',
    );
  }

  const bytes = Buffer.from(encoded, 'base64');
  const { createHash } = await import('node:crypto');
  const digest = createHash('sha256').update(bytes).digest('hex');
  if (digest !== doc.source.sha256) {
    return errorResponse(
      500,
      'wiki.snapshot_mismatch',
      'The raw file bytes do not match the snapshot digest.',
      'Stop publishing this candidate and rebuild from the pinned commit.',
    );
  }

  const filename = rawUrl.slice(rawUrl.lastIndexOf('/') + 1);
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
