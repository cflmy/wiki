import { describe, expect, it } from 'vitest';
import { canonicalUrl, resolveSiteConfig } from '../lib/site';

describe('site configuration', () => {
  it('uses the global origin and the domestic alternate by default', () => {
    const site = resolveSiteConfig({});
    expect(site.origin).toBe('https://wiki.cflmy.com');
    expect(site.kind).toBe('global');
    expect(site.alternateOrigin).toBe('https://wiki.cflmy.cn');
    expect(site.isPreview).toBe(false);
  });

  it('detects the domestic site from its origin', () => {
    const site = resolveSiteConfig({ NEXT_PUBLIC_SITE_URL: 'https://wiki.cflmy.cn' });
    expect(site.kind).toBe('domestic');
    expect(site.alternateOrigin).toBe('https://wiki.cflmy.com');
    expect(site.alternateLabel).toBe('全球站');
  });

  it('marks preview deployments as non-indexable and without a site switch', () => {
    const site = resolveSiteConfig({
      NEXT_PUBLIC_SITE_URL: 'https://preview.example.vercel.app',
      VERCEL_ENV: 'preview',
    });
    expect(site.kind).toBe('preview');
    expect(site.isPreview).toBe(true);
    expect(site.alternateOrigin).toBeNull();
  });

  it('keeps canonical references on the global origin', () => {
    expect(canonicalUrl('/docs/marqdo/cli/readme?x=1#section')).toBe(
      'https://wiki.cflmy.com/docs/marqdo/cli/readme',
    );
  });

  it('rejects non-http origins instead of trusting arbitrary hosts', () => {
    expect(() => resolveSiteConfig({ NEXT_PUBLIC_SITE_URL: 'javascript:alert(1)' })).toThrow();
  });
});
