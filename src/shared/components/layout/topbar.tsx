'use client';

import { SystemRole } from '@/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { Bell, LogOut, Menu, Moon, Radio, Sun } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/client';
import { useMyProfile, useUnreadCount } from '../../api/queries';
import { useSSE } from '../../hooks/use-sse';
import { useAuthStore } from '../../stores/auth.store';
import { useThemeStore } from '../../stores/theme.store';
import { Avatar } from '../ui/avatar';
import { Button } from '../ui/button';
import { Modal } from '../ui/modal';
import { NotificationDrawer } from './notification-drawer';

interface TopbarProps {
  onMobileMenuToggle?: () => void;
}

const ROUTE_NAMES: Record<string, string> = {
  '/dashboard': 'Overview',
  '/projects': 'Projects',
  '/work-planner': 'Squad & Daily Work',
  '/team': 'Team Directory',
  '/tasks': 'Daily Tasks',
  '/analytics': 'Analytics',
  '/user-activity': 'User Activity',
  '/audit': 'Audit Trail',
  '/role-assign': 'Manage Roles',
  '/manage-roles': 'Manage Roles',
};

export function Topbar({ onMobileMenuToggle }: TopbarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const { user, profile, refreshToken, clearAuth } = useAuthStore();
  const { theme, toggleTheme } = useThemeStore();
  useMyProfile();
  const { data: unreadData } = useUnreadCount();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleSSE = useCallback(
    (eventType: string, data: unknown) => {
      if (eventType === 'notification') {
        const notif = data as { title?: string; message?: string };
        toast.success(`${notif.title ?? 'Update'}: ${notif.message ?? ''}`, {
          icon: '🔔',
          duration: 3500,
        });
        void qc.invalidateQueries({ queryKey: ['notifications'] });
        void qc.invalidateQueries({ queryKey: ['tasks'] });
      } else if (eventType === 'galaxy_update') {
        void qc.invalidateQueries({ queryKey: ['analytics'] });
        void qc.invalidateQueries({ queryKey: ['tasks'] });
        void qc.invalidateQueries({ queryKey: ['projects'] });
      }
    },
    [qc],
  );

  const { connected } = useSSE(handleSSE);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      if (refreshToken) await apiClient.post('/auth/logout', { refreshToken });
    } catch { /* ignore */ } finally {
      setLogoutModalOpen(false);
      setLoggingOut(false);
      qc.clear();
      clearAuth();
      router.replace('/login');
    }
  };

  const unreadCount = unreadData?.count ?? 0;
  const currentRouteName =
    ROUTE_NAMES[pathname] ??
    (pathname.startsWith('/projects/')
      ? 'Project Workspace'
      : pathname.startsWith('/role-assign') || pathname.startsWith('/manage-roles')
        ? 'Manage Roles'
        : 'Command Center');

  const displayName = profile?.fullName ?? user?.email ?? 'User';
  const displayRole =
    user?.systemRole === SystemRole.SUPER_ADMIN
      ? 'Super Admin'
      : (user?.systemRole?.replaceAll('_', ' ') ?? profile?.companyRole?.replaceAll('_', ' ') ?? 'User');

  return (
    <>
      <header className="sticky top-0 z-20 flex h-11 items-center justify-between border-b border-[var(--border)] bg-[var(--bg-surface)] px-3 sm:px-4 shrink-0">
        {/* Left */}
        <div className="flex items-center gap-3">
          <button
            onClick={onMobileMenuToggle}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] md:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-3.5 w-3.5" />
          </button>

          <span className="text-sm font-semibold text-[var(--text-primary)] tracking-tight">
            {currentRouteName}
          </span>
        </div>

        {/* Right */}
        <div className="flex items-center gap-1.5">
          {/* SSE status */}
          <div className="hidden sm:flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs">
            <Radio
              className={`h-2.5 w-2.5 shrink-0 ${connected ? 'text-emerald-400' : 'text-[var(--text-muted)]'}`}
            />
            <span className={connected ? 'text-emerald-400' : 'text-[var(--text-muted)]'}>
              {connected ? 'Live' : 'Offline'}
            </span>
          </div>

          {/* Theme */}
          <button
            onClick={toggleTheme}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            aria-label="Toggle theme"
          >
            {theme === 'dark'
              ? <Sun className="h-3.5 w-3.5 text-amber-400" />
              : <Moon className="h-3.5 w-3.5" />}
          </button>

          {/* Notifications */}
          <button
            onClick={() => setDrawerOpen(true)}
            className="relative flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
            aria-label="Notifications"
          >
            <Bell className="h-3.5 w-3.5" />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-brand-500 px-0.5 text-[8px] font-bold text-white">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {/* User pill */}
          <div className="flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] pl-2 pr-1 py-1">
            <Avatar
              name={displayName}
              color={profile?.avatarColor ?? '#5b6cf6'}
              size="sm"
            />
            <div className="hidden text-left lg:block">
              <div className="text-xs font-semibold text-[var(--text-primary)] leading-tight max-w-[120px] truncate">
                {displayName}
              </div>
              <div className="text-[9px] text-[var(--text-muted)] leading-tight capitalize">
                {displayRole}
              </div>
            </div>
            <button
              onClick={() => setLogoutModalOpen(true)}
              className="ml-0.5 rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-red-400 transition"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <NotificationDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <Modal
        open={logoutModalOpen}
        onClose={() => {
          if (!loggingOut) setLogoutModalOpen(false);
        }}
        title="Confirm Sign Out"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-400">
              <LogOut className="h-4 w-4" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Are you sure you want to log out?
              </p>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Your active session for <span className="font-medium text-[var(--text-secondary)]">{displayName}</span> will be closed and you will need to sign in again.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] pt-3">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setLogoutModalOpen(false)}
              disabled={loggingOut}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="md"
              loading={loggingOut}
              onClick={handleLogout}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log Out</span>
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
