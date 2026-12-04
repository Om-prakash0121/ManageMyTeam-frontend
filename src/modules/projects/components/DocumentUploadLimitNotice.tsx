'use client';

import { AlertTriangle, X } from 'lucide-react';

export const MAX_DOCUMENT_SIZE_MB = 100;
export const MAX_DOCUMENT_SIZE_BYTES = MAX_DOCUMENT_SIZE_MB * 1024 * 1024;

export interface OversizedFileWarning {
  key: string;
  name: string;
  size: number;
}

export function formatDocumentBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function partitionSelectedFiles(files: File[]): {
  valid: File[];
  oversized: OversizedFileWarning[];
} {
  const valid: File[] = [];
  const oversized: OversizedFileWarning[] = [];

  for (const file of files) {
    if (file.size > MAX_DOCUMENT_SIZE_BYTES) {
      oversized.push({
        key: `${file.name}:${file.size}`,
        name: file.name,
        size: file.size,
      });
    } else {
      valid.push(file);
    }
  }

  return { valid, oversized };
}

export function MaxDocumentSizeCallout() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--brand-border)] bg-[var(--brand-muted)]/60 px-3 py-1.5 text-[11px] text-[var(--text-primary)]">
      <span className="font-medium">
        Highest allowed file size:{' '}
        <strong className="font-semibold text-brand-600 dark:text-brand-400">
          {MAX_DOCUMENT_SIZE_MB} MB per file
        </strong>
      </span>
      <span className="text-[var(--text-muted)]">Files larger than {MAX_DOCUMENT_SIZE_MB} MB are blocked</span>
    </div>
  );
}

export function OversizedFilesWarning({
  warnings,
  onDismiss,
}: {
  warnings: OversizedFileWarning[];
  onDismiss: (key: string) => void;
}) {
  if (warnings.length === 0) return null;

  return (
    <div
      role="alert"
      className="space-y-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-500"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />
        <div className="min-w-0">
          <p className="font-semibold text-red-500">
            Upload blocked — file exceeds {MAX_DOCUMENT_SIZE_MB} MB maximum limit
          </p>
          <p className="mt-0.5 text-[11px] text-red-400">
            The following file(s) cannot be uploaded. Remove the warning or choose a file under{' '}
            {MAX_DOCUMENT_SIZE_MB} MB to continue.
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        {warnings.map((w) => (
          <div
            key={w.key}
            className="flex items-center justify-between gap-2 rounded border border-red-500/30 bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px]"
          >
            <div className="min-w-0 truncate">
              <span className="font-semibold text-[var(--text-primary)]">{w.name}</span>{' '}
              <span className="font-mono text-red-500">({formatDocumentBytes(w.size)})</span>
              <span className="text-[var(--text-muted)]">
                {' '}
                · max {MAX_DOCUMENT_SIZE_MB} MB
              </span>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(w.key)}
              className="shrink-0 rounded p-0.5 text-red-400 hover:bg-red-500/15 hover:text-red-500 transition"
              title="Dismiss warning"
              aria-label={`Dismiss warning for ${w.name}`}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
