'use client';

interface BrandLogoProps {
  variant?: 'mark' | 'lockup' | 'full';
  size?: number;
  subtitle?: string;
  className?: string;
}

export function BrandLogo({
  variant = 'lockup',
  size = 28,
  subtitle,
  className = '',
}: BrandLogoProps) {
  const markImages = (
    <>
      <img
        src="/logo-mark.png"
        alt="ManageMyTeam"
        className="h-full w-full object-contain select-none dark:hidden"
      />
      <img
        src="/logo-mark-dark.png"
        alt="ManageMyTeam"
        className="hidden h-full w-full object-contain select-none dark:block"
      />
    </>
  );

  if (variant === 'full') {
    return (
      <div className={`inline-flex flex-col items-center gap-2 ${className}`}>
        <div
          style={{ width: size > 28 ? size : 52, height: size > 28 ? size : 52 }}
          className="flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/90 p-1.5 shadow-sm"
        >
          {markImages}
        </div>
        <div className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
          ManageMy<span className="text-[#14b8a6]">Team</span>
        </div>
      </div>
    );
  }

  if (variant === 'mark') {
    return (
      <div
        style={{ width: size, height: size }}
        className={`inline-flex shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5 shadow-sm overflow-hidden ${className}`}
      >
        {markImages}
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2.5 min-w-0 ${className}`}>
      <div
        style={{ width: size, height: size }}
        className="flex shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5 shadow-sm overflow-hidden"
      >
        {markImages}
      </div>
      <div className="min-w-0">
        <div className="truncate text-sm font-bold tracking-tight text-[var(--text-primary)]">
          ManageMy<span className="text-[#14b8a6]">Team</span>
        </div>
        {subtitle && (
          <div className="text-[9px] text-[var(--text-muted)] font-mono tracking-wide">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
