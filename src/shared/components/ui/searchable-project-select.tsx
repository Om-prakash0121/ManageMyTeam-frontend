'use client';

import { Check, ChevronDown, FolderKanban, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

export interface ProjectSelectOption {
  id: string;
  name: string;
  code?: string;
  count?: number;
}

export interface SearchableProjectSelectProps {
  value: string;
  onChange: (projectId: string) => void;
  options: ProjectSelectOption[];
  allOptionLabel?: string;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Searchable dropdown selector for projects with live code/name filtering.
 */
export function SearchableProjectSelect({
  value,
  onChange,
  options,
  allOptionLabel,
  placeholder = 'Select project',
  ariaLabel = 'Select project',
  className = '',
}: SearchableProjectSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 0);
    const onMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.id === value) ?? null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.name.toLowerCase().includes(q) ||
        (opt.code ?? '').toLowerCase().includes(q),
    );
  }, [options, query]);

  const triggerLabel = selectedOption
    ? `${selectedOption.code ? `${selectedOption.code} — ` : ''}${selectedOption.name}${
        selectedOption.count !== undefined ? ` (${selectedOption.count})` : ''
      }`
    : allOptionLabel ?? placeholder;

  const handleSelect = (nextId: string) => {
    onChange(nextId);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className="flex h-8 w-full items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-primary)] outline-none hover:border-brand-500/40 focus:border-brand-500 transition"
      >
        <span className="flex items-center gap-1.5 min-w-0 truncate">
          <FolderKanban className="h-3.5 w-3.5 shrink-0 text-brand-500" />
          <span className="truncate">{triggerLabel}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute left-0 top-full z-50 mt-1.5 w-full min-w-[260px] rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] shadow-xl overflow-hidden"
        >
          {/* Integrated Search Bar */}
          <div className="border-b border-[var(--border-muted)] bg-[var(--bg-elevated)]/60 p-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search projects..."
                className="h-8 w-full rounded-md border border-[var(--border)] bg-[var(--bg-surface)] pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  aria-label="Clear search"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto py-1">
            {allOptionLabel && !query.trim() && (
              <button
                type="button"
                role="option"
                aria-selected={value === ''}
                onClick={() => handleSelect('')}
                className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition ${
                  value === ''
                    ? 'bg-brand-500/10 text-brand-500 font-semibold'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                }`}
              >
                <span className="truncate">{allOptionLabel}</span>
                {value === '' && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            )}

            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-[var(--text-muted)]">
                No projects match &ldquo;{query}&rdquo;
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.id === value;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleSelect(opt.id)}
                    className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition ${
                      isSelected
                        ? 'bg-brand-500/10 text-brand-500 font-semibold'
                        : 'text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {opt.code && (
                        <span className="shrink-0 rounded border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]">
                          {opt.code}
                        </span>
                      )}
                      <span className="truncate">{opt.name}</span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {opt.count !== undefined && (
                        <span className="rounded-full bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                          {opt.count}
                        </span>
                      )}
                      {isSelected && <Check className="h-3.5 w-3.5 text-brand-500" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
