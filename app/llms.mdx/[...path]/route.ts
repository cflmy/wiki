import { docsLlms } from '@/lib/source';
import { manifest } from '@/lib/snapshot';

export const revalidate = false;
// Other paths are 404s and never cached responses.
export const dynamicParams = false;

export async function GET(_req: Request, { params }: RouteContext<'/llms.mdx/[...path]'>) {
  const { path } = await params;
  const pathname = `/${path.join('/')}`;
  const response = (await docsLlms.serve(pathname)) ?? new Response(null, { status: 404 });
  const headers = new Headers(response.headers);
  headers.set('X-Robots-Tag', 'noindex');
  headers.set('X-Wiki-Snapshot-Id', manifest.snapshot_id);
  headers.set('Vary', 'Accept');

  if (!response.ok) return new Response(response.body, { status: response.status, headers });

  let text = await response.text();
  if (pathname.endsWith('/llms.txt') || pathname === '/llms.txt') {
    text = `> snapshot: \`${manifest.snapshot_id}\`\n\n${text}`;
  }
  return new Response(text, { status: response.status, headers });
}

export async function generateStaticParams() {
  const params: { path: string[] }[] = [];
  for (const file of await docsLlms.files()) {
    // `/llms.txt` and `/llms-full.txt` have their own routes.
    if (!/^\/llms(-full)?\.txt$/.test(file)) {
      params.push({ path: decodeURI(file).slice(1).split('/') });
    }
  }
  return params;
}
