'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  alternateSiteLabel,
  alternateSiteUrl,
  isPreview,
  siteSwitchUrl,
} from '@/lib/shared';

/**
 * Explicit cross-site switch. It never redirects based on region/UA and keeps
 * the current path, query and hash; runtime links stay on the current site.
 */
export function SiteSwitch() {
  const pathname = usePathname() || '/';
  const [suffix, setSuffix] = useState('');

  useEffect(() => {
    setSuffix(window.location.search + window.location.hash);
  }, []);

  if (isPreview || !alternateSiteUrl) return null;
  const href = `${siteSwitchUrl(pathname)}${suffix}`;

  return (
    <a
      href={href}
      className="inline-flex items-center rounded-md border px-2.5 py-1.5 text-xs font-medium text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-foreground"
      aria-label={`切换到${alternateSiteLabel}`}
    >
      {alternateSiteLabel}
    </a>
  );
}
