'use client';

import { AppModule, Permission, SystemRole } from '@/contracts';
import { clsx } from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  CheckSquare,
  FolderKanban,
  LayoutDashboard,
  PanelLeft,
  Shield,
  ShieldCheck,
  Users,
  UsersRound,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useAuthStore } from '../../stores/auth.store';
import { BrandLogo } from '../ui/brand-logo';

interface SidebarProps {
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export function Sidebar({ mobileOpen = false, onMobileClose }: SidebarProps) {
  const pathname = usePathname();
  const hasModuleAccess = useAuthStore((s) => s.hasModuleAccess);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const profile = useAuthStore((s) => s.profile);
  const user = useAuthStore((s) => s.user);
  const [collapsed, setCollapsed] = useState(false);

  const navItems = [
    { href: '/dashboard',    label: 'Overview',           icon: LayoutDashboard, module: AppModule.GALAXY,       badge: 'Live' },
    { href: '/projects',     label: 'Projects',           icon: FolderKanban,    module: AppModule.PROJECTS },
    { href: '/work-planner', label: 'Squad & Daily Work', icon: UsersRound,      module: AppModule.WORK_PLANNER },
    { href: '/team',         label: 'Team',               icon: Users,           module: AppModule.TEAM },
    { href: '/tasks',        label: 'Daily Tasks',        icon: CheckSquare,     module: AppModule.TASKS },
    { href: '/analytics',     label: 'Analytics',          icon: BarChart3,       module: AppModule.ANALYTICS },
    { href: '/user-activity', label: 'User Activity',      icon: Activity,        module: AppModule.USER_ACTIVITY },
    {
      href: '/audit',
      label: 'Audit Trail',
      icon: Shield,
      module: AppModule.AUDIT,
      customCheck: hasPermission(Permission.audit_read),
    },
    {
      href: '/role-assign',
      label: 'Manage Roles',
      icon: ShieldCheck,
      module: AppModule.ROLE_ASSIGN,
    },
  ];

  const visibleNav = navItems.filter((i) => {
    if (!hasModuleAccess(i.module)) return false;
    if (i.customCheck !== undefined && !i.customCheck) return false;
    return true;
  });

  const displayName = profile?.fullName ?? user?.email ?? 'Enterprise User';
  const displayRole =
    user?.systemRole === SystemRole.SUPER_ADMIN
      ? 'Super Admin'
      : (user?.systemRole?.replaceAll('_', ' ') ?? profile?.companyRole?.replaceAll('_', ' ') ?? 'Staff');

  const initials = displayName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const renderNavLinks = (isMobile = false) => (
    <nav className="flex-1 overflow-y-auto py-1.5 px-1.5">
      {visibleNav.map((item) => {
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => { if (isMobile && onMobileClose) onMobileClose(); }}
            className={clsx(
              'group relative flex items-center rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-all duration-100 mb-0.5',
              collapsed && !isMobile ? 'justify-center' : 'gap-2.5',
              active
                ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]',
            )}
            title={collapsed && !isMobile ? item.label : undefined}
          >
            {/* Active indicator bar */}
            {active && (
              <span className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r-full bg-brand-500" />
            )}
            <Icon
              className={clsx(
                'h-4 w-4 shrink-0',
                active ? 'text-brand-400' : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]',
              )}
            />
            {(!collapsed || isMobile) && (
              <div className="flex flex-1 items-center justify-between min-w-0">
                <span className="truncate">{item.label}</span>
                {item.badge && (
                  <span className="ml-auto rounded-sm bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-400">
                    {item.badge}
                  </span>
                )}
              </div>
            )}
          </Link>
        );
      })}
    </nav>
  );

  /* ── Desktop Sidebar ─────────────────────────────────────────────────── */
  return (
    <>
      <aside
        className={clsx(
          'sticky top-0 hidden h-screen flex-col border-r border-[var(--border)] bg-[var(--bg-surface)] transition-all duration-200 md:flex z-30 shrink-0',
          collapsed ? 'w-14' : 'w-52',
        )}
      >
        {/* Brand header */}
        <div className="flex h-11 items-center justify-between border-b border-[var(--border)] px-2.5 shrink-0">
          {!collapsed ? (
            <>
              <Link href="/dashboard" className="min-w-0">
                <BrandLogo variant="lockup" size={28} subtitle="v1.0 Monolith" />
              </Link>
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition cursor-ew-resize"
              >
                <PanelLeft className="h-4 w-4" />
              </button>
            </>
          ) : (
            <div className="group/logo relative mx-auto flex h-8 w-8 items-center justify-center">
              <Link
                href="/dashboard"
                tabIndex={-1}
                aria-label="ManageMyTeam Home"
                className="flex items-center justify-center transition-opacity duration-150 group-hover/logo:opacity-0"
              >
                <BrandLogo variant="mark" size={28} />
              </Link>
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                className="absolute inset-0 flex items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)] shadow-sm2 opacity-0 scale-90 transition-all duration-150 group-hover/logo:opacity-100 group-hover/logo:scale-100 focus-visible:opacity-100 focus-visible:scale-100 hover:bg-[var(--bg-hover)] cursor-ew-resize"
              >
                <PanelLeft className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {renderNavLinks(false)}

        {/* User footer */}
        {!collapsed && (
          <div className="border-t border-[var(--border)] p-2.5 shrink-0">
            <div className="flex items-center gap-2.5 rounded-md bg-[var(--bg-elevated)] px-2.5 py-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-500/20 text-[11px] font-bold text-brand-400">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                  {displayName}
                </div>
                <div className="truncate text-[10px] text-[var(--text-muted)] capitalize">
                  {displayRole}
                </div>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onMobileClose}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative z-10 flex h-full w-72 max-w-[80vw] flex-col border-r border-[var(--border)] bg-[var(--bg-surface)] shadow-modal"
            >
              <div className="flex h-13 items-center justify-between border-b border-[var(--border)] px-3 py-2">
                <Link href="/dashboard" onClick={onMobileClose}>
                  <BrandLogo variant="lockup" size={28} />
                </Link>
                <button
                  onClick={onMobileClose}
                  className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-secondary)]"
                  aria-label="Close menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {renderNavLinks(true)}

              <div className="border-t border-[var(--border)] p-3 text-[10px] text-[var(--text-muted)]">
                CQRS · Outbox · SSE
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
