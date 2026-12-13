import Link from 'next/link';
import { ArrowRight, Braces, FileJson, Search, ShieldCheck } from 'lucide-react';
import { getProjects, getSnapshotId } from '@/lib/snapshot';
import { absoluteUrl, appName } from '@/lib/shared';
import { MarqdoAudienceLinks } from '@/components/marqdo-audience-links';
import { SiteSwitch } from '@/components/site-switch';

export default function HomePage() {
  const projects = getProjects();
  const snapshot = getSnapshotId();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-12 px-6 py-14 md:py-20">
      <link rel="describedby" href={absoluteUrl('/llms.txt')} />
      <section className="flex flex-col gap-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-fd-muted-foreground">
          {appName}
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight md:text-5xl">
          Marqdo 文档
        </h1>
        <p className="max-w-2xl text-lg leading-relaxed text-fd-muted-foreground">
          用 Markdown 编写可检索的知识与可调用的程序，查阅语言、工具链和生态组件的公开资料。
        </p>
        <MarqdoAudienceLinks />
        <div className="flex flex-wrap gap-3">
          <Link
            href="/search"
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-fd-accent"
          >
            <Search className="size-4" />
            搜索文档
          </Link>
          <Link
            href="/docs/wiki/mcp"
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-fd-accent"
          >
            <Braces className="size-4" />
            接入 MCP
          </Link>
          <SiteSwitch />
          <Link
            href="/llms.txt"
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-fd-accent"
          >
            <FileJson className="size-4" />
            llms.txt
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-xl font-semibold">项目与站点说明</h2>
          <Link href="/docs" className="text-sm font-medium underline underline-offset-4">
            全部文档
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={project.id === 'wiki' ? '/docs/wiki' : `/docs/${project.id}`}
              className="group rounded-xl border p-5 transition-colors hover:bg-fd-accent/60"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-semibold">{project.name}</h3>
                <span className="text-xs text-fd-muted-foreground">{project.docs} 篇</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-fd-muted-foreground">
                {project.description}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium">
                打开项目 <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border p-5">
          <div className="flex items-center gap-2 font-semibold">
            <Search className="size-4" />
            AI 与搜索
          </div>
          <p className="mt-2 text-sm leading-relaxed text-fd-muted-foreground">
            网页搜索与 MCP 检索共享同一索引和同一发布快照。普通 AI 可读取{' '}
            <Link href="/llms.txt" className="underline underline-offset-4">
              llms.txt
            </Link>{' '}
            与逐页 Markdown。
          </p>
        </div>
        <div className="rounded-xl border p-5">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="size-4" />
            来源与快照
          </div>
          <p className="mt-2 break-all font-mono text-xs text-fd-muted-foreground">
            snapshot_id: {snapshot}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-fd-muted-foreground">
            HTML、Markdown、原始文件、LLMS 与 MCP 绑定同一快照。来源固定到精确提交，运行时不需要 Git 凭证。
          </p>
          <Link
            href="/knowledge/manifest.json"
            className="mt-3 inline-block text-sm font-medium underline underline-offset-4"
          >
            查看知识清单
          </Link>
        </div>
      </section>
    </main>
  );
}
