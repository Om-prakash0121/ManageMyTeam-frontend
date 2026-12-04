'use client';

import React, { useMemo, useState } from 'react';
import { NotificationType, type NotificationDto } from '@/contracts';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  CheckSquare,
  Clock,
  Flame,
  FolderKanban,
  Radio,
  Shield,
  Sparkles,
  X,
} from 'lucide-react';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadCount,
} from '../../api/queries';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
}

const TYPE_CONFIG: Record<
  string,
  {
    icon: React.ElementType;
    badgeBg: string;
    iconColor: string;
    badgeBorder: string;
    defaultTitle: string;
  }
> = {
  [NotificationType.TASK_COMPLETED]: {
    icon: CheckCircle2,
    badgeBg: 'bg-emerald-500/10',
    iconColor: 'text-emerald-400',
    badgeBorder: 'border-emerald-500/20',
    defaultTitle: 'Task Completed',
  },
  [NotificationType.TASK_ASSIGNED]: {
    icon: CheckSquare,
    badgeBg: 'bg-brand-500/10',
    iconColor: 'text-brand-400',
    badgeBorder: 'border-brand-500/20',
    defaultTitle: 'Task Assigned',
  },
  [NotificationType.TASK_STATUS_CHANGED]: {
    icon: Clock,
    badgeBg: 'bg-sky-500/10',
    iconColor: 'text-sky-400',
    badgeBorder: 'border-sky-500/20',
    defaultTitle: 'Task Updated',
  },
  [NotificationType.PROJECT_ASSIGNED]: {
    icon: FolderKanban,
    badgeBg: 'bg-violet-500/10',
    iconColor: 'text-violet-400',
    badgeBorder: 'border-violet-500/20',
    defaultTitle: 'Project Assignment',
  },
  [NotificationType.PROJECT_UPDATED]: {
    icon: Sparkles,
    badgeBg: 'bg-amber-500/10',
    iconColor: 'text-amber-400',
    badgeBorder: 'border-amber-500/20',
    defaultTitle: 'Project Update',
  },
  [NotificationType.STANDUP_REMINDER]: {
    icon: Flame,
    badgeBg: 'bg-orange-500/10',
    iconColor: 'text-orange-400',
    badgeBorder: 'border-orange-500/20',
    defaultTitle: 'Daily Standup Reminder',
  },
  [NotificationType.SYSTEM]: {
    icon: Shield,
    badgeBg: 'bg-purple-500/10',
    iconColor: 'text-purple-400',
    badgeBorder: 'border-purple-500/20',
    defaultTitle: 'System Notification',
  },
};

function formatRelativeTime(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
}

export function NotificationDrawer({ open, onClose }: NotificationDrawerProps) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const { data, isLoading } = useNotifications(false);
  const { data: unreadData } = useUnreadCount();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const allItems: NotificationDto[] = data?.items ?? [];
  const unreadCount = unreadData?.count ?? allItems.filter((i) => !i.isRead).length;

  const displayItems = useMemo(() => {
    if (filter === 'unread') {
      return allItems.filter((i) => !i.isRead);
    }
    return allItems;
  }, [allItems, filter]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 320 }}
            className="relative z-10 flex h-full w-full max-w-full sm:max-w-[420px] flex-col border-l border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-modal"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--brand-muted)] text-brand-400 border border-[var(--brand-border)]">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-[var(--text-primary)] tracking-tight">
                      Notifications
                    </h2>
                    {unreadCount > 0 && (
                      <span className="rounded-md bg-[var(--brand-muted)] px-1.5 py-0.5 text-[10px] font-semibold text-brand-400 border border-[var(--brand-border)]">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">Live SSE event stream</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => markAllRead.mutate()}
                    disabled={markAllRead.isPending}
                    className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition disabled:opacity-50"
                    title="Mark all as read"
                  >
                    <CheckCheck className="h-3.5 w-3.5 text-brand-400" />
                    <span className="hidden sm:inline">Mark all read</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
                  aria-label="Close notification panel"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${filter === 'all'
                  ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
              >
                <span>All</span>
                <span className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--text-muted)]">
                  {allItems.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setFilter('unread')}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${filter === 'unread'
                  ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
              >
                <span>Unread</span>
                {unreadCount > 0 && (
                  <span className="rounded bg-brand-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>
            </div>

            {/* List */}
            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {isLoading && (
                <div className="flex flex-col items-center justify-center py-16 text-[var(--text-muted)] gap-2">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
                  <p className="text-xs">Loading notifications...</p>
                </div>
              )}

              {!isLoading && displayItems.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[var(--border)] bg-[var(--bg-elevated)]/40 py-14 px-4 text-center my-4">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--brand-muted)] text-brand-400 border border-[var(--brand-border)]">
                    <Bell className="h-5 w-5" />
                  </div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {filter === 'unread' ? 'No unread notifications' : 'All caught up'}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)] max-w-xs leading-relaxed">
                    {filter === 'unread'
                      ? 'You have reviewed all incoming notifications.'
                      : 'Live events from projects, standups, and tasks appear here in real time.'}
                  </p>
                  {filter === 'unread' && allItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilter('all')}
                      className="mt-3 text-xs text-brand-400 hover:underline"
                    >
                      View all notifications
                    </button>
                  )}
                </div>
              )}

              {displayItems.map((n) => {
                const config = TYPE_CONFIG[n.type] ?? {
                  icon: Bell,
                  badgeBg: 'bg-brand-500/10',
                  iconColor: 'text-brand-400',
                  badgeBorder: 'border-brand-500/20',
                  defaultTitle: n.title,
                };
                const IconComponent = config.icon;

                return (
                  <div
                    key={n.id}
                    onClick={() => {
                      if (!n.isRead) markRead.mutate(n.id);
                    }}
                    className={`group relative flex items-start gap-3 rounded-lg border p-3.5 transition-all duration-100 cursor-pointer ${n.isRead
                      ? 'border-[var(--border)] bg-[var(--bg-elevated)]/40 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]'
                      : 'border-[var(--brand-border)] bg-[var(--brand-muted)] text-[var(--text-primary)] hover:border-brand-400 border-l-2 border-l-brand-500'
                      }`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${config.badgeBg} ${config.iconColor} ${config.badgeBorder}`}
                    >
                      <IconComponent className="h-4 w-4" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs font-semibold tracking-tight truncate ${n.isRead ? 'text-[var(--text-secondary)]' : 'text-[var(--text-primary)]'
                            }`}
                        >
                          {n.title || config.defaultTitle}
                        </span>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!n.isRead && (
                            <span className="h-2 w-2 rounded-full bg-brand-400" title="Unread" />
                          )}
                          {!n.isRead && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                markRead.mutate(n.id);
                              }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded text-[var(--text-muted)] hover:text-emerald-400"
                              title="Mark as read"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p
                        className={`mt-1 text-xs leading-relaxed ${n.isRead ? 'text-[var(--text-muted)]' : 'text-[var(--text-secondary)]'
                          }`}
                      >
                        {n.message}
                      </p>

                      <div className="mt-2 flex items-center gap-1.5 text-[10px] text-[var(--text-muted)] font-mono">
                        <Clock className="h-3 w-3" />
                        <span>{formatRelativeTime(n.createdAt)}</span>
                        <span>·</span>
                        <span>
                          {new Date(n.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg-elevated)] px-5 py-3 text-xs text-[var(--text-muted)]">
              <div className="flex items-center gap-1.5">
                <Radio className="h-3 w-3 text-emerald-400" />
                <span className="font-medium text-[var(--text-secondary)]">Real-time sync</span>
              </div>
              <span className="font-mono">
                {allItems.length} total
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
