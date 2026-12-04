import { forwardRef, type InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, className = '', ...props },
  ref,
) {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-xs font-medium text-[var(--text-secondary)] tracking-wide">
          {label}
        </label>
      )}
      <input
        ref={ref}
        suppressHydrationWarning
        className={`
          w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)]
          px-3 py-1.5 text-sm text-[var(--text-primary)]
          placeholder:text-[var(--text-muted)]
          outline-none transition
          focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20
          disabled:opacity-50 disabled:cursor-not-allowed
          ${error ? 'border-red-500 focus:ring-red-500/20' : ''}
          ${className}
        `}
        {...props}
      />
      {hint && !error && <p className="text-xs text-[var(--text-muted)]">{hint}</p>}
      {error && <p className="text-xs font-medium text-red-400">{error}</p>}
    </div>
  );
});
