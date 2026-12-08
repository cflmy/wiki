import type { DocStatus } from '@/lib/schema';
import type { DocSource } from '@/lib/snapshot';

export const statusLabels: Record<DocStatus, string> = {
  current: '现行',
  proposed: '提案',
  superseded: '已被取代',
  historical: '历史',
  reference: '参考',
  experimental: '实验',
};

export const statusDescriptions: Record<DocStatus, string> = {
  current: '责任仓库认定为现行规范',
  proposed: '尚未生效的提案',
  superseded: '已被新文档取代',
  historical: '历史资料，不自动适用',
  reference: '参考资料',
  experimental: '实验性内容',
};

export function shortCommit(commit: string): string {
  return commit.length > 12 ? commit.slice(0, 12) : commit;
}

export function commitUrl(source: DocSource): string | null {
  if (!source.url) return null;
  return source.url;
}

export function sourceLabel(source: DocSource): string {
  return `${source.repository}@${shortCommit(source.commit)}`;
}
