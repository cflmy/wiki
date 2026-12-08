import { docsLlms } from '@/lib/source';
import { serveWikiText } from '@/lib/wiki-text';

export const revalidate = false;
// Other paths are 404s and never cached responses.
export const dynamicParams = false;

export async function GET(_req: Request, { params }: RouteContext<'/llms.mdx/[...path]'>) {
  const { path } = await params;
  return serveWikiText(`/${path.join('/')}`);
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
