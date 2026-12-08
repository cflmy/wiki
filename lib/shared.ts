import { PRIMARY_SITE_URL, canonicalUrl, resolveSiteConfig } from '@/lib/site';

export const appName = 'CFLMY Wiki';
export const appDescription =
  'CFLMY 公共知识门户：可阅读、可检索、可追溯，并提供只读远程 MCP。';

export const docsRoute = '/docs';

const site = resolveSiteConfig();

/** Origin of this deployment (.com, .cn, or a preview origin). */
export const siteUrl = site.origin;
export const siteKind = site.kind;
export const isPrimarySite = site.isPrimary;
export const isPreview = site.isPreview;
export const canonicalSelf = site.canonicalSelf;
export const alternateSiteUrl = site.alternateOrigin;
export const alternateSiteLabel = site.alternateLabel;

/** Canonical references always point at the global public site. */
export const canonicalSiteUrl = PRIMARY_SITE_URL;

export const isProduction = !isPreview && process.env.NODE_ENV === 'production';
export const isIndexable =
  !isPreview && (isProduction || process.env.WIKI_ALLOW_INDEXING === 'true');

export const gitConfig = {
  user: 'cflmy',
  repo: 'wiki',
  branch: 'main',
} as const;

export function absoluteUrl(path: string): string {
  return `${siteUrl}${path.startsWith('/') ? path : `/${path}`}`;
}

export function canonicalUrlFor(path: string): string {
  if (canonicalSelf) return absoluteUrl(path);
  return canonicalUrl(path);
}

export function siteSwitchUrl(pathname: string): string | null {
  if (!alternateSiteUrl) return null;
  return `${alternateSiteUrl}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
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
