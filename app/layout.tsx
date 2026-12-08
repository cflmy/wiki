import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { appDescription, appName, canonicalUrlFor, isIndexable, siteUrl } from '@/lib/shared';
import './global.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: appName,
    template: `%s | ${appName}`,
  },
  description: appDescription,
  applicationName: appName,
  robots: isIndexable
    ? { index: true, follow: true }
    : { index: false, follow: false, nocache: true },
  alternates: { canonical: canonicalUrlFor('/') },
  openGraph: {
    type: 'website',
    siteName: appName,
    title: appName,
    description: appDescription,
    url: canonicalUrlFor('/'),
  },
};

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider>{children}</RootProvider>
      </body>
    </html>
  );
}
