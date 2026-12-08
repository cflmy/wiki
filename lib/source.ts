import { getSlugs, llms, loader } from 'fumadocs-core/source';
import { metaSchema } from 'fumadocs-core/source/schema';
import { defineDocs } from 'fumadocs-mdx/macro';
import { asMarkdownPath } from '@/lib/document-path';
import { defaultVisibleStatuses, wikiPageSchema } from '@/lib/schema';
import { getSnapshotId } from '@/lib/snapshot';
import { absoluteUrl, canonicalUrlFor, docsRoute, siteUrl } from '@/lib/shared';

const local = defineDocs({
  dir: 'content/local',
  docs: { schema: wikiPageSchema },
  meta: { schema: metaSchema },
});

const imported = defineDocs({
  dir: 'content/imported',
  docs: { schema: wikiPageSchema },
  meta: { schema: metaSchema },
});

/**
 * The single Fumadocs source for local Wiki pages and imported project pages.
 * Both collections are committed snapshots; nothing is fetched at runtime.
 */
export const source = loader(
  {
    local: local.toFumadocsSource(),
    imported: imported.toFumadocsSource(),
  },
  {
    baseUrl: docsRoute,
    slugs(file, next) {
      if (file.type === 'local' && /\.mq\.md$/i.test(file.path)) {
        return getSlugs(asMarkdownPath(file.path));
      }
      return next();
    },
  },
);

export const docsLlms = llms(source, {
  renderPage: async (page) => {
    const url = canonicalUrlFor(page.url);
    const sourceLine = `\n\n> doc_id: \`${page.data.doc_id}\` · project: \`${page.data.project}\` · status: \`${page.data.status}\` · owner: \`${page.data.owner}\`\n> canonical: ${url}\n> snapshot: \`${getSnapshotId()}\`\n> site: ${siteUrl}\n\n`;

    return `# ${page.data.title}\n${sourceLine}${await page.data.getText('processed')}`;
  },
  // Historical and proposed material is readable by page, but it is not mixed
  // into the default discovery/aggregation surface.
  filter: (page) => defaultVisibleStatuses.includes(page.data.status),
  // Every folder is an independently readable section, so project-level and
  // sub-project `/llms.txt` / `/llms-full.txt` files are generated.
  section: () => ({ collapse: true }),
  renderUrl: (node) => absoluteUrl(node.url),
});
