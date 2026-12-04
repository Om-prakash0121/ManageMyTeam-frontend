'use client';

import { AppShell } from '@/shared/components/layout/app-shell';
import { useAuthGuard } from '@/shared/hooks/use-auth-guard';
import { useMyPermissions } from '@/shared/api/queries';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { ready } = useAuthGuard();
  useMyPermissions();

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] text-sm text-slate-300">
        Verifying session...
      </div>
    );
  }

  return <AppShell>{children}</AppShell>;
}
