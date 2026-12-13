import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { SiteLogo } from '@/components/site-logo';
import { gitConfig } from '@/lib/shared';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: <SiteLogo />,
      url: '/',
    },
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
    links: [
      { text: 'Marqdo 文档', url: '/docs/marqdo' },
      { text: '搜索', url: '/search' },
      { text: 'MCP', url: '/docs/wiki/mcp' },
      { text: '知识清单', url: '/knowledge/manifest.json' },
    ],
  };
}
