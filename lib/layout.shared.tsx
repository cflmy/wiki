import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { appName, gitConfig } from '@/lib/shared';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: appName,
      url: '/',
    },
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
    links: [
      { text: '文档', url: '/docs' },
      { text: '搜索', url: '/search' },
      { text: 'MCP', url: '/docs/wiki/mcp' },
      { text: '知识清单', url: '/knowledge/manifest.json' },
    ],
  };
}
