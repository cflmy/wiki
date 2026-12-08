import { getProjects, getSnapshotId } from '@/lib/snapshot';
import { SearchClient } from '@/components/search-client';

export const metadata = {
  title: '搜索',
  description: '搜索 CFLMY Wiki 的公开知识，按项目和状态筛选。',
};

export default function SearchPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-12">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-fd-muted-foreground">
          Search
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">搜索公开知识</h1>
        <p className="mt-2 text-sm text-fd-muted-foreground">
          与 MCP 共享同一索引与快照。默认仅返回现行、参考和实验内容。
        </p>
      </div>
      <SearchClient projects={getProjects()} snapshotId={getSnapshotId()} />
    </main>
  );
}
