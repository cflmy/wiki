export const appName = 'CFLMY Wiki';
export const appDescription =
  'CFLMY 公共知识门户：可阅读、可检索、可追溯，并提供只读远程 MCP。';

export const docsRoute = '/docs';

export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://wiki.cflmy.com'
).replace(/\/+$/, '');

export const isProduction = process.env.VERCEL_ENV === 'production';
export const isIndexable = isProduction || process.env.WIKI_ALLOW_INDEXING === 'true';

export const gitConfig = {
  user: 'cflmy',
  repo: 'wiki',
  branch: 'main',
} as const;

export function absoluteUrl(path: string): string {
  return `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

export function docHtmlUrl(docId: string): string {
  return `${docsRoute}/${docId}`;
}

export function docMarkdownUrl(docId: string): string {
  return `${docsRoute}/${docId}.md`;
}

export function docRawUrl(docId: string, extension: string): string {
  return `/raw/${docId}.${extension}`;
}
