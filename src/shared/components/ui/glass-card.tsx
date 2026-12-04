import { clsx } from 'clsx';
import type { HTMLAttributes } from 'react';

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  glow?: 'brand' | 'emerald' | 'none';
  hoverEffect?: boolean;
  noPadding?: boolean;
}

/**
 * Production-grade flat card — Linear / GitHub style.
 * No glassmorphism, no glows. Clean border + subtle shadow.
 */
export function GlassCard({
  glow = 'none',
  hoverEffect = false,
  noPadding = false,
  className,
  children,
  ...props
}: GlassCardProps) {
  return (
    <div
      className={clsx(
        'rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] shadow-card transition-all duration-150',
        !noPadding && 'p-3 sm:p-3.5',
        hoverEffect &&
          'hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] cursor-pointer',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
