'use client';

import { clsx } from 'clsx';
import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      'bg-brand-500 hover:bg-brand-600 text-white border border-brand-600/50 shadow-sm2',
    secondary:
      'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border)] shadow-sm2',
    danger:
      'bg-red-600 hover:bg-red-700 text-white border border-red-700/50 shadow-sm2',
    ghost:
      'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] border border-transparent',
    outline:
      'border border-[var(--brand-border)] bg-[var(--brand-muted)] text-brand-400 hover:bg-brand-500/20 hover:border-brand-500/40',
  };

  const sizes = {
    sm: 'px-2.5 py-1 text-xs min-h-[28px] gap-1.5',
    md: 'px-3 py-1.5 text-sm min-h-[32px] gap-1.5',
    lg: 'px-4 py-2 text-sm min-h-[38px] gap-2',
  };

  return (
    <button
      suppressHydrationWarning
      disabled={disabled || loading}
      className={clsx(
        'inline-flex items-center justify-center rounded-md font-medium tracking-tight transition-all duration-150',
        'active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/50',
        'disabled:opacity-40 disabled:cursor-not-allowed select-none whitespace-nowrap',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
      )}
      {children}
    </button>
  );
}
