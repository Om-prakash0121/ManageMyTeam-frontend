'use client';

import React from 'react';
import Link from 'next/link';
import { type AppModule } from '@/contracts';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { useAuthStore } from '../../stores/auth.store';
import { Button } from '../ui/button';

interface ModuleGuardProps {
  module: AppModule;
  children: React.ReactNode;
}

export function ModuleGuard({ module, children }: ModuleGuardProps) {
  const hasModuleAccess = useAuthStore((s) => s.hasModuleAccess);
  const user = useAuthStore((s) => s.user);

  if (!hasModuleAccess(module)) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center p-4 sm:p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 text-red-400 mb-4">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)] mb-2">
          Access Restricted
        </h2>
        <p className="max-w-md text-sm text-[var(--text-muted)] mb-6 leading-relaxed">
          Your role (<span className="text-brand-400 font-semibold font-mono">{user?.systemRole ?? 'CURRENT_ROLE'}</span>) does not have access to the <span className="text-[var(--text-primary)] font-medium">{module}</span> module. Please contact your Super Administrator to request permission.
        </p>
        <Link href="/dashboard">
          <Button variant="secondary" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Overview
          </Button>
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
