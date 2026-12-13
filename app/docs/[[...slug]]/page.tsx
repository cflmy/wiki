import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/docs/page';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { getMDXComponents } from '@/components/mdx';
import { MarqdoAudienceLinks } from '@/components/marqdo-audience-links';
import { StatusBadge } from '@/components/status-badge';
import { getDocByDocId, getSnapshotId } from '@/lib/snapshot';
import { source } from '@/lib/source';
import { shortCommit } from '@/lib/provenance';
import { SiteSwitch } from '@/components/site-switch';
import { absoluteUrl, canonicalUrlFor, docsRoute } from '@/lib/shared';

export default async function Page(props: PageProps<'/docs/[[...slug]]'>) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const { body: MDX, toc } = await page.data.load();
  const doc = getDocByDocId(page.data.doc_id);
  const markdownUrl = `${page.url}.md`;
  const projectUrl = `${docsRoute}/${page.data.project}`;
  const llmsIndexUrl = page.url === docsRoute ? '/llms.txt' : `${projectUrl}/llms.txt`;

  return (
    <DocsPage toc={toc} full={page.data.full}>
      <link rel="describedby" href={absoluteUrl(llmsIndexUrl)} />
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={page.data.status} />
        <SiteSwitch />
        <span className="text-xs text-fd-muted-foreground">
          {page.data.project} · {page.data.owner}
        </span>
      </div>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      <div className="flex flex-row flex-wrap gap-2 items-center border-b pb-6">
        <MarkdownCopyButton markdownUrl={markdownUrl} />
        <ViewOptionsPopover
          markdownUrl={markdownUrl}
          githubUrl={
            doc?.source.url ??
            `https://github.com/cflmy/wiki/tree/main/${doc?.source.path ?? ''}`
          }
        />
        {doc ? (
          <a
            href={doc.raw_url}
            className="inline-flex items-center rounded-md border px-2.5 py-1.5 text-xs font-medium hover:bg-fd-accent"
          >
            原始文件
          </a>
        ) : null}
      </div>
      {page.url === projectUrl && (
        <nav aria-label="机器可读文档" className="flex flex-wrap gap-x-4 text-sm underline underline-offset-4">
          <a href={llmsIndexUrl}>项目 LLMS 索引</a>
          <a href={`${projectUrl}/llms-full.txt`}>项目全文</a>
        </nav>
      )}
      {(page.url === docsRoute || page.url === `${docsRoute}/marqdo`) && <MarqdoAudienceLinks />}
      <DocsBody>
        <MDX
          components={getMDXComponents({
            a: createRelativeLink(source, page),
          })}
        />
      </DocsBody>
      {doc ? (
        <footer className="mt-10 border-t pt-4 text-xs leading-relaxed text-fd-muted-foreground">
          <p>
            来源：{doc.source.repository}@{shortCommit(doc.source.commit)} ·{' '}
            <code>{doc.source.path}</code>
          </p>
          <p className="mt-1">
            SHA-256 <code className="break-all">{doc.source.sha256}</code>
          </p>
          <p className="mt-1 break-all">
            doc_id <code>{doc.doc_id}</code> · snapshot <code>{getSnapshotId()}</code> ·{' '}
            <Link href="/knowledge/manifest.json" className="underline underline-offset-2">
              清单
            </Link>
          </p>
        </footer>
      ) : null}
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: PageProps<'/docs/[[...slug]]'>): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();

  const doc = getDocByDocId(page.data.doc_id);

  return {
    title: page.data.title,
    description: page.data.description,
    alternates: {
      canonical: canonicalUrlFor(doc?.url ?? page.url),
      types: { 'text/markdown': absoluteUrl(`${page.url}.md`) },
    },
    openGraph: {
      type: 'article',
      title: page.data.title,
      description: page.data.description,
      url: canonicalUrlFor(doc?.url ?? page.url),
    },
    other: {
      'wiki:doc_id': page.data.doc_id,
      'wiki:snapshot_id': getSnapshotId(),
    },
  };
}
