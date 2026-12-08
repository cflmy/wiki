import { docsLlms } from '@/lib/source';
import { manifest } from '@/lib/snapshot';

export const revalidate = false;

export async function GET() {
  const response = await docsLlms.serve('/llms-full.txt');
  if (!response) return new Response('llms-full.txt is unavailable\n', { status: 404 });

  const body = await response.arrayBuffer();
  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex');
  headers.set('Vary', 'Accept');
  headers.set('X-Wiki-Snapshot-Id', manifest.snapshot_id);

  if (body.byteLength > manifest.limits.full_llms_bytes) {
    return Response.json(
      {
        error: {
          code: 'wiki.response_limit',
          message: 'The full LLMS aggregate exceeds the configured limit.',
          reason: `llms-full.txt is ${body.byteLength} bytes; limit is ${manifest.limits.full_llms_bytes}.`,
          suggestion:
            'Use /llms.txt or a project-level /docs/<project>/llms-full.txt, then read individual pages.',
        },
        snapshot_id: manifest.snapshot_id,
      },
      { status: 413, headers: { 'X-Robots-Tag': 'noindex' } },
    );
  }

  return new Response(body, { status: response.status, headers });
}
