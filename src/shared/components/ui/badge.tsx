import { clsx } from 'clsx';

/* ── Status / priority semantic colours ─────────────────────────────────── */
const STATUS_STYLES: Record<string, string> = {
  ACTIVE:      'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 ring-0',
  DONE:        'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  COMPLETED:   'bg-violet-500/10  text-violet-400  border-violet-500/20',
  IN_PROGRESS: 'bg-amber-500/10   text-amber-400   border-amber-500/20',
  IN_REVIEW:   'bg-sky-500/10     text-sky-400     border-sky-500/20',
  PLANNING:    'bg-blue-500/10    text-blue-400    border-blue-500/20',
  TODO:        'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border)]',
  ON_HOLD:     'bg-amber-500/10   text-amber-400   border-amber-500/20',
  ON_LEAVE:    'bg-amber-500/10   text-amber-400   border-amber-500/20',
  BLOCKED:     'bg-red-500/10     text-red-400     border-red-500/20',
  URGENT:      'bg-red-500/12     text-red-400     border-red-500/25',
  CRITICAL:    'bg-red-500/12     text-red-400     border-red-500/25',
  HIGH:        'bg-orange-500/10  text-orange-400  border-orange-500/20',
  MEDIUM:      'bg-blue-500/10    text-blue-400    border-blue-500/20',
  LOW:         'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border)]',
  INACTIVE:    'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border)]',
  ARCHIVED:    'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border)]',
};

const DOT_COLORS: Record<string, string> = {
  ACTIVE:      'bg-emerald-400',
  DONE:        'bg-emerald-400',
  COMPLETED:   'bg-violet-400',
  IN_PROGRESS: 'bg-amber-400',
  IN_REVIEW:   'bg-sky-400',
  PLANNING:    'bg-blue-400',
  TODO:        'bg-slate-500',
  ON_HOLD:     'bg-amber-400',
  BLOCKED:     'bg-red-400',
  CRITICAL:    'bg-red-400',
  HIGH:        'bg-orange-400',
  MEDIUM:      'bg-blue-400',
  LOW:         'bg-slate-500',
};

export function Badge({
  label,
  showDot = false,
  className,
}: {
  label: string;
  showDot?: boolean;
  className?: string;
}) {
  const style =
    STATUS_STYLES[label] ??
    'bg-[var(--brand-muted)] text-brand-400 border-[var(--brand-border)]';
  const dotColor = DOT_COLORS[label] ?? 'bg-brand-400';

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5',
        'text-[11px] font-medium tracking-wide uppercase select-none',
        style,
        className,
      )}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotColor}`} />}
      {label.replaceAll('_', ' ')}
    </span>
  );
}
