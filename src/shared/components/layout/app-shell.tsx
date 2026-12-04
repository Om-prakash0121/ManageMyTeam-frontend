'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useThemeStore } from '../../stores/theme.store';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const pathname = usePathname();
  const applyTheme = useThemeStore((s) => s.applyTheme);

  useEffect(() => { applyTheme(); }, [applyTheme]);
  useEffect(() => { setMobileNavOpen(false); }, [pathname]);

  return (
    <div className="flex min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] antialiased selection:bg-brand-500/30 selection:text-[var(--text-primary)]">
      <Sidebar mobileOpen={mobileNavOpen} onMobileClose={() => setMobileNavOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMobileMenuToggle={() => setMobileNavOpen((prev) => !prev)} />
        <main className="flex-1 overflow-y-auto">
          <div className="w-full px-3 py-2.5 sm:px-4 sm:py-3">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
