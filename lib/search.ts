import { createFromSource } from 'fumadocs-core/search/server';
import { source } from '@/lib/source';

/**
 * One index for both the web search route and MCP search. Tags carry project
 * and status so both entry points can apply the same filters.
 */
export const searchAPI = createFromSource(source, {
  buildIndex: async (page) => {
    const loaded = await page.data.load();
    const structuredData =
      typeof page.data.structuredData === 'function'
        ? await page.data.structuredData()
        : (page.data.structuredData ?? loaded.structuredData);

    return {
      id: page.url,
      title: page.data.title,
      description: page.data.description,
      url: page.url,
      structuredData,
      tag: [page.data.project, page.data.status],
    };
  },
});
