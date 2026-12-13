import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const audiences = [
  {
    href: '/docs/marqdo/users',
    title: '使用者文档',
    description: '编写和验证 .mq.md，用知识编译为人和智能体建立可查证的开发流程。',
  },
  {
    href: '/docs/marqdo/developers',
    title: '开发者文档',
    description: '贡献 Marqdo 源码，定位组件与协议，运行对应的验收检查。',
  },
];

export function MarqdoAudienceLinks() {
  return (
    <nav aria-label="Marqdo 文档入口" className="grid gap-3 sm:grid-cols-2">
      {audiences.map(({ href, title, description }) => (
        <Link
          key={href}
          href={href}
          className="group flex flex-col gap-2 rounded-xl border p-5 transition-colors hover:bg-fd-accent/60"
        >
          <span className="flex items-center justify-between gap-3 font-semibold">
            {title}
            <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
          <span className="text-sm leading-relaxed text-fd-muted-foreground">{description}</span>
        </Link>
      ))}
    </nav>
  );
}
