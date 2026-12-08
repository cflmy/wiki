import type { MetadataRoute } from 'next';
import { defaultVisibleStatuses } from '@/lib/schema';
import { manifest } from '@/lib/snapshot';
import { absoluteUrl, isIndexable } from '@/lib/shared';

export default function sitemap(): MetadataRoute.Sitemap {
  if (!isIndexable) return [];

  const seen = new Set<string>();
  const entries: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl('/'),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: absoluteUrl('/docs'),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
  ];
  seen.add(absoluteUrl('/'));
  seen.add(absoluteUrl('/docs'));

  for (const doc of manifest.docs) {
    if (!defaultVisibleStatuses.includes(doc.status)) continue;
    const url = absoluteUrl(doc.url);
    if (seen.has(url)) continue;
    seen.add(url);
    entries.push({
      url,
      changeFrequency: 'weekly',
      priority: doc.status === 'current' ? 0.8 : 0.6,
    });
  }

  return entries;
}
