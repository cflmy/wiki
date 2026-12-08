import type { DocStatus } from '@/lib/schema';
import { statusDescriptions, statusLabels } from '@/lib/provenance';

const styles: Record<DocStatus, string> = {
  current: 'border-emerald-600/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
  reference: 'border-sky-600/30 bg-sky-500/10 text-sky-800 dark:text-sky-300',
  experimental: 'border-amber-600/30 bg-amber-500/10 text-amber-800 dark:text-amber-300',
  proposed: 'border-violet-600/30 bg-violet-500/10 text-violet-800 dark:text-violet-300',
  historical: 'border-zinc-600/30 bg-zinc-500/10 text-zinc-700 dark:text-zinc-300',
  superseded: 'border-rose-600/30 bg-rose-500/10 text-rose-800 dark:text-rose-300',
};

export function StatusBadge({ status }: { status: DocStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${styles[status]}`}
      title={statusDescriptions[status]}
    >
      {statusLabels[status]}
      <code className="ml-1 opacity-60">{status}</code>
    </span>
  );
}
