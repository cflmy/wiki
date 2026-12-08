import { defaultVisibleStatuses } from '@/lib/schema';
import { absoluteUrl, appDescription, appName, canonicalUrlFor, isIndexable } from '@/lib/shared';
import { getDocByUrl, manifest } from '@/lib/snapshot';
import { docsLlms } from '@/lib/source';

export async function serveWikiText(pathname: string): Promise<Response> {
  const response = await docsLlms.serve(pathname);
  const headers = new Headers(response?.headers);
  headers.set('X-Wiki-Snapshot-Id', manifest.snapshot_id);
  headers.set('Vary', 'Accept');

  const doc = getDocByUrl(pathname);
  if (!isIndexable || !response?.ok || (doc && !defaultVisibleStatuses.includes(doc.status))) {
    headers.set('X-Robots-Tag', 'noindex');
  }
  if (!response) return new Response(null, { status: 404, headers });
  if (!response.ok) return new Response(response.body, { status: response.status, headers });

  if (doc) headers.set('Link', `<${canonicalUrlFor(doc.url)}>; rel="canonical"`);

  if (pathname === '/llms-full.txt') {
    const body = await response.arrayBuffer();
    if (body.byteLength > manifest.limits.full_llms_bytes) {
      headers.set('X-Robots-Tag', 'noindex');
      headers.set('Content-Type', 'application/json');
      return Response.json(
        {
          error: {
            code: 'wiki.response_limit',
            message: 'The full LLMS aggregate exceeds the configured limit.',
            reason: `llms-full.txt is ${body.byteLength} bytes; limit is ${manifest.limits.full_llms_bytes}.`,
            suggestion: 'Use /llms.txt or /docs/<project>/llms-full.txt, then read individual pages.',
          },
          snapshot_id: manifest.snapshot_id,
        },
        { status: 413, headers },
      );
    }
    return new Response(body, { status: response.status, headers });
  }

  if (pathname.endsWith('/llms.txt')) {
    const text = await response.text();
    const [heading] = text.split('\n', 1);
    const isRoot = pathname === '/llms.txt';
    const snapshot = `> snapshot: \`${manifest.snapshot_id}\``;
    const summary = isRoot ? `> ${appDescription}\n>\n${snapshot}` : snapshot;
    const full = isRoot ? `- [全站全文](${absoluteUrl('/llms-full.txt')})\n` : '';
    const index = `${isRoot ? `# ${appName}` : heading}\n\n${summary}\n\n## 文档\n\n${full}${text.slice(heading.length).trim()}\n`;
    return new Response(index, { status: response.status, headers });
  }

  return new Response(response.body, { status: response.status, headers });
}
