import { docsLlms } from '@/lib/source';
import { manifest } from '@/lib/snapshot';

export const revalidate = false;

export async function GET() {
  const response = await docsLlms.serve('/llms.txt');
  if (!response) return new Response('llms.txt is unavailable\n', { status: 404 });

  const text = await response.text();
  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex');
  headers.set('Vary', 'Accept');
  headers.set('X-Wiki-Snapshot-Id', manifest.snapshot_id);

  return new Response(`> snapshot: \`${manifest.snapshot_id}\`\n\n${text}`, {
    status: response.status,
    headers,
  });
}
