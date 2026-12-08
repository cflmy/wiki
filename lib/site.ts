/**
 * Publication sites. The canonical knowledge URL is always the global site;
 * each deployment can serve the same snapshot under its own origin.
 */
export const PRIMARY_SITE_URL = 'https://wiki.cflmy.com';
export const DOMESTIC_SITE_URL = 'https://wiki.cflmy.cn';

export const siteKinds = ['global', 'domestic', 'preview'] as const;
export type SiteKind = (typeof siteKinds)[number];

export interface SiteConfig {
  /** Origin used for this deployment's own links, sitemap and robots host. */
  origin: string;
  kind: SiteKind;
  isPrimary: boolean;
  isPreview: boolean;
  /** Use the current site as canonical when the primary lacks an equivalent page. */
  canonicalSelf: boolean;
  /** Origin of the other public site, for the explicit site switch. */
  alternateOrigin: string | null;
  alternateLabel: string | null;
}

function parseOrigin(value: string, label: string): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} must be an absolute http(s) URL, received: ${value}`);
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error(`${label} must use http or https, received: ${value}`);
  }
  return url.origin;
}

function detectKind(origin: string): SiteKind {
  if (origin === DOMESTIC_SITE_URL) return 'domestic';
  if (origin === PRIMARY_SITE_URL) return 'global';
  return 'preview';
}

export function resolveSiteConfig(
  env: Record<string, string | undefined> = process.env,
): SiteConfig {
  const configuredOrigin = env.NEXT_PUBLIC_SITE_URL
    ? parseOrigin(env.NEXT_PUBLIC_SITE_URL, 'NEXT_PUBLIC_SITE_URL')
    : PRIMARY_SITE_URL;
  const requestedKind = env.NEXT_PUBLIC_SITE_KIND as SiteKind | undefined;
  const kind =
    requestedKind && (siteKinds as readonly string[]).includes(requestedKind)
      ? requestedKind
      : detectKind(configuredOrigin);
  const isPreview =
    kind === 'preview' ||
    env.VERCEL_ENV === 'preview' ||
    env.EDGEONE_ENV === 'preview' ||
    env.NEXT_PUBLIC_SITE_PREVIEW === 'true';
  const normalizedKind: SiteKind = isPreview ? 'preview' : kind;

  return {
    origin: configuredOrigin,
    kind: normalizedKind,
    isPrimary: normalizedKind === 'global',
    isPreview,
    canonicalSelf: env.NEXT_PUBLIC_CANONICAL_SELF === 'true',
    alternateOrigin:
      normalizedKind === 'domestic'
        ? PRIMARY_SITE_URL
        : normalizedKind === 'global'
          ? DOMESTIC_SITE_URL
          : null,
    alternateLabel:
      normalizedKind === 'domestic' ? '全球站' : normalizedKind === 'global' ? '国内站' : null,
  };
}

/** Stable relative path for a canonical knowledge URL. */
export function pathnameOf(pathOrUrl: string): string {
  try {
    if (/^https?:\/\//.test(pathOrUrl)) return new URL(pathOrUrl).pathname;
  } catch {
    // Fall through to the raw value; manifest paths are already trusted.
  }
  const withoutHash = pathOrUrl.split('#')[0] ?? pathOrUrl;
  return withoutHash.split('?')[0] ?? withoutHash;
}

/** Canonical reference is always the global site, independent of deployment. */
export function canonicalUrl(pathOrUrl: string): string {
  const pathname = pathnameOf(pathOrUrl);
  return `${PRIMARY_SITE_URL}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}

/** Same-site URL for the current deployment. */
export function absoluteUrlFor(origin: string, pathOrUrl: string): string {
  const pathname = pathnameOf(pathOrUrl);
  return `${origin}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}
