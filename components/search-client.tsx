'use client';

import { useState, type FormEvent } from 'react';

interface Project {
  id: string;
  name: string;
}

interface SearchResult {
  id: string;
  url: string;
  type: 'page' | 'heading' | 'text';
  content: string;
  breadcrumbs?: string[];
}

const statuses = ['', 'current', 'reference', 'experimental', 'proposed', 'historical', 'superseded'];

export function SearchClient({
  projects,
  snapshotId,
}: {
  projects: Project[];
  snapshotId: string;
}) {
  const [query, setQuery] = useState('');
  const [project, setProject] = useState('');
  const [status, setStatus] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ query, limit: '20' });
    const tags = [project, status].filter(Boolean);
    if (tags.length) params.set('tag', tags.join(','));
    try {
      const response = await fetch(`/api/search?${params.toString()}`);
      if (!response.ok) throw new Error(`search failed with HTTP ${response.status}`);
      const data = (await response.json()) as SearchResult[];
      setResults(data);
      setSearched(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setResults([]);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border p-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="中文术语、英文术语、CLI 命令或错误码"
            className="min-w-0 flex-1 rounded-lg border bg-fd-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-fd-ring"
            aria-label="搜索关键词"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground disabled:opacity-50"
          >
            {loading ? '搜索中…' : '搜索'}
          </button>
        </div>
        <div className="flex flex-wrap gap-3 text-sm">
          <label className="flex items-center gap-2">
            项目
            <select
              value={project}
              onChange={(event) => setProject(event.target.value)}
              className="rounded-md border bg-fd-background px-2 py-1"
            >
              <option value="">全部</option>
              {projects.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            状态
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className="rounded-md border bg-fd-background px-2 py-1"
            >
              {statuses.map((item) => (
                <option key={item} value={item}>
                  {item || '默认范围'}
                </option>
              ))}
            </select>
          </label>
        </div>
      </form>

      {error ? (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-300">
          {error}。请缩短关键词或稍后重试。
        </p>
      ) : null}

      {searched && !loading ? (
        <p className="text-xs text-fd-muted-foreground">
          {results.length} 条结果 · snapshot <code className="break-all">{snapshotId}</code>
        </p>
      ) : null}

      <ul className="flex flex-col gap-3">
        {results.map((result) => (
          <li key={result.id} className="rounded-lg border p-4">
            <a href={result.url} className="font-medium underline underline-offset-4">
              {result.breadcrumbs?.join(' / ') || result.url}
            </a>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-fd-muted-foreground">
              {result.content}
            </p>
          </li>
        ))}
      </ul>

      {searched && !loading && results.length === 0 && !error ? (
        <p className="text-sm text-fd-muted-foreground">
          没有匹配结果。可尝试缩小关键词、切换项目/状态，或从 <a href="/docs" className="underline">文档目录</a> 浏览。
        </p>
      ) : null}
    </div>
  );
}
