'use client';

import type {
  UserActivityTimelineItemDto,
  UserDailyProgressDto,
  UserSessionDto,
  UserWorkAssignmentDto,
} from '@/contracts';
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FolderKanban,
  Laptop,
  LogIn,
  LogOut,
  Shield,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../../../shared/components/ui/badge';
import { GlassCard } from '../../../shared/components/ui/glass-card';

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds < 0) return '—';
  if (seconds < 60) return `${seconds}s`;
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

function summarizeUserAgent(ua: string | null): string {
  if (!ua) return '';
  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('Chrome/')) return 'Chrome';
  if (ua.includes('Firefox/')) return 'Firefox';
  if (ua.includes('Safari/') && !ua.includes('Chrome')) return 'Safari';
  return ua.slice(0, 28);
}

const CATEGORY_STYLE: Record<string, { badge: string; dot: string }> = {
  AUTH: {
    badge: 'bg-sky-500/10 text-sky-500 border-sky-500/25',
    dot: 'bg-sky-500',
  },
  PROJECT: {
    badge: 'bg-brand-500/10 text-brand-400 border-brand-500/25',
    dot: 'bg-brand-500',
  },
  TASK: {
    badge: 'bg-amber-500/10 text-amber-500 border-amber-500/25',
    dot: 'bg-amber-500',
  },
  STANDUP: {
    badge: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
    dot: 'bg-emerald-500',
  },
  TEAM: {
    badge: 'bg-violet-500/10 text-violet-400 border-violet-500/25',
    dot: 'bg-violet-500',
  },
  IAM: {
    badge: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
    dot: 'bg-rose-500',
  },
};

export function TimelinePanel({ items }: { items: UserActivityTimelineItemDto[] }) {
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const visible =
    categoryFilter === 'ALL' ? items : items.filter((item) => item.category === categoryFilter);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-1.5 flex-wrap">
        {(['ALL', 'AUTH', 'TASK', 'PROJECT', 'STANDUP', 'TEAM', 'IAM'] as const).map((cat) => {
          const count =
            cat === 'ALL' ? items.length : items.filter((i) => i.category === cat).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
                categoryFilter === cat
                  ? 'border-brand-500/35 bg-brand-500/15 text-brand-400'
                  : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat === 'ALL' ? `All (${count})` : `${cat} (${count})`}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <GlassCard className="py-8 text-center text-xs text-[var(--text-muted)]">
          No activity events recorded for the selected filters.
        </GlassCard>
      ) : (
        <GlassCard noPadding className="divide-y divide-[var(--border-muted)] overflow-hidden">
          {visible.map((item) => {
            const catStyle = CATEGORY_STYLE[item.category] ?? {
              badge: 'border-[var(--border)] text-[var(--text-muted)]',
              dot: 'bg-slate-400',
            };
            return (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 px-3.5 py-2.5 hover:bg-[var(--bg-hover)]/60 transition"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${catStyle.dot}`} />
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${catStyle.badge}`}
                      >
                        {item.category}
                      </span>
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </span>
                      {item.projectName && (
                        <span className="inline-flex items-center gap-1 rounded bg-[var(--bg-elevated)] border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">
                          <FolderKanban className="h-3 w-3 text-brand-400" />
                          {item.projectName}
                        </span>
                      )}
                    </div>

                    {item.description && (
                      <p className="text-xs text-[var(--text-muted)] leading-snug">
                        {item.description}
                      </p>
                    )}

                    {(item.actorName || item.subjectName) && (
                      <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] flex-wrap">
                        {item.actorName && (
                          <span>
                            By{' '}
                            <strong className="text-[var(--text-secondary)]">
                              {item.actorName}
                            </strong>
                          </span>
                        )}
                        {item.subjectName && item.subjectName !== item.actorName && (
                          <span className="inline-flex items-center gap-1">
                            <ArrowRight className="h-3 w-3" />
                            <strong className="text-[var(--text-secondary)]">
                              {item.subjectName}
                            </strong>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <span
                  title={item.eventType}
                  className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] font-mono text-[var(--text-muted)] whitespace-nowrap shrink-0"
                >
                  {formatDateTime(item.occurredAt)}
                </span>
              </div>
            );
          })}
        </GlassCard>
      )}
    </div>
  );
}

export function SessionsPanel({ sessions }: { sessions: UserSessionDto[] }) {
  if (sessions.length === 0) {
    return (
      <GlassCard className="py-8 text-center text-xs text-[var(--text-muted)]">
        No login or logout sessions recorded in this date window yet.
      </GlassCard>
    );
  }

  return (
    <GlassCard noPadding className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            <tr>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Status</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Login Time</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Logout Time</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Last Active</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Duration</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Client / IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-muted)]">
            {sessions.map((s) => {
              const browser = summarizeUserAgent(s.userAgent);
              return (
                <tr key={s.id} className="hover:bg-[var(--bg-hover)]/60 transition">
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        s.status === 'ACTIVE'
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                          : s.status === 'LOGGED_OUT'
                            ? 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                            : 'border-amber-500/30 bg-amber-500/10 text-amber-500'
                      }`}
                    >
                      {s.status === 'ACTIVE' ? (
                        <LogIn className="h-3 w-3" />
                      ) : (
                        <LogOut className="h-3 w-3" />
                      )}
                      {s.status.replaceAll('_', ' ')}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[var(--text-primary)] whitespace-nowrap">
                    {formatDateTime(s.loginAt)}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[var(--text-secondary)] whitespace-nowrap">
                    {s.logoutAt
                      ? formatDateTime(s.logoutAt)
                      : s.status === 'ACTIVE'
                        ? 'Session active'
                        : '—'}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[var(--text-muted)] whitespace-nowrap">
                    {formatDateTime(s.lastSeenAt)}
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <span className="rounded bg-brand-500/10 border border-brand-500/20 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-brand-400">
                      {formatDuration(s.durationSeconds)}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[var(--text-muted)] whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <Laptop className="h-3.5 w-3.5 shrink-0" />
                      <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                        {s.ipAddress ?? '—'}
                      </span>
                      {browser && (
                        <span
                          className="rounded bg-[var(--bg-elevated)] border border-[var(--border)] px-1.5 py-0.5 text-[10px]"
                          title={s.userAgent ?? undefined}
                        >
                          {browser}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}

export function WorkAttributionPanel({
  assignedToUser,
  assignedByUser,
  userName,
}: {
  assignedToUser: UserWorkAssignmentDto[];
  assignedByUser: UserWorkAssignmentDto[];
  userName: string;
}) {
  const [direction, setDirection] = useState<'TO_USER' | 'BY_USER'>('TO_USER');
  const rows = direction === 'TO_USER' ? assignedToUser : assignedByUser;
  const completedCount = rows.filter((r) => r.status === 'DONE').length;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5">
          <button
            type="button"
            onClick={() => setDirection('TO_USER')}
            className={`rounded-md px-3 py-1 text-xs font-medium transition ${
              direction === 'TO_USER'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm2 border border-[var(--border)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            Assigned to {userName} ({assignedToUser.length})
          </button>
          <button
            type="button"
            onClick={() => setDirection('BY_USER')}
            className={`rounded-md px-3 py-1 text-xs font-medium transition ${
              direction === 'BY_USER'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm2 border border-[var(--border)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
            }`}
          >
            Assigned by {userName} ({assignedByUser.length})
          </button>
        </div>

        {rows.length > 0 && (
          <div className="text-[11px] font-mono text-[var(--text-muted)]">
            <span className="font-semibold text-emerald-500">{completedCount}</span> of{' '}
            <span className="font-semibold text-[var(--text-primary)]">{rows.length}</span>{' '}
            completed
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <GlassCard className="py-8 text-center text-xs text-[var(--text-muted)]">
          {direction === 'TO_USER'
            ? 'No tasks assigned to this user in the selected date window.'
            : 'No tasks assigned by this user in the selected date window.'}
        </GlassCard>
      ) : (
        <GlassCard noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold whitespace-nowrap min-w-[210px]">
                    Work Item
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Project</th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">
                    {direction === 'TO_USER' ? 'Assigned By' : 'Assigned To'}
                  </th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Status</th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Priority</th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Date</th>
                  <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-muted)]">
                {rows.map((w) => (
                  <tr key={w.taskId} className="hover:bg-[var(--bg-hover)]/60 transition">
                    <td className="px-3.5 py-2.5 min-w-[210px] max-w-[300px]">
                      <div className="font-semibold text-[var(--text-primary)] leading-snug">
                        {w.title}
                      </div>
                      {w.completedAt && (
                        <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-emerald-500 font-mono whitespace-nowrap">
                          <CheckCircle2 className="h-2.5 w-2.5 shrink-0" />
                          Done {formatDateTime(w.completedAt)}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 max-w-[190px]">
                      <div className="flex items-center gap-1.5">
                        <span className="shrink-0 rounded bg-[var(--brand-muted)] border border-[var(--brand-border)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand-400">
                          {w.projectCode}
                        </span>
                        <span
                          className="truncate text-[var(--text-secondary)]"
                          title={w.projectName}
                        >
                          {w.projectName}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-[var(--text-primary)] font-medium">
                        {direction === 'TO_USER' ? (
                          <Shield className="h-3.5 w-3.5 text-brand-400 shrink-0" />
                        ) : (
                          <UserCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        )}
                        {direction === 'TO_USER' ? w.assignedByName : w.assigneeName}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <Badge label={w.status} showDot />
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <Badge label={w.priority} />
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[var(--text-muted)] whitespace-nowrap">
                      {w.taskDate}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[var(--text-secondary)] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[var(--text-muted)] shrink-0" />
                        {w.actualMinutes ? `${w.actualMinutes}m` : `${w.estimatedMinutes ?? 60}m est`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}
    </div>
  );
}

export function DailyProgressPanel({ rows }: { rows: UserDailyProgressDto[] }) {
  const activeRows = rows.filter(
    (r) =>
      r.loginCount > 0 ||
      r.tasksAssigned > 0 ||
      r.standupLogged ||
      r.eventsCount > 0,
  );

  if (activeRows.length === 0) {
    return (
      <GlassCard className="py-8 text-center text-xs text-[var(--text-muted)]">
        No daily progress recorded in this date window yet.
      </GlassCard>
    );
  }

  return (
    <GlassCard noPadding className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            <tr>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Date</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Sessions</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Assigned</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap min-w-[160px]">
                Completion Progress
              </th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Blocked</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Logged Time</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Standup</th>
              <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Events</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-muted)]">
            {activeRows.map((d) => {
              const rate =
                d.tasksAssigned > 0
                  ? Math.round((d.tasksCompleted / d.tasksAssigned) * 100)
                  : 0;
              return (
                <tr key={d.date} className="hover:bg-[var(--bg-hover)]/60 transition">
                  <td className="px-3 py-2.5 font-mono font-semibold text-[var(--text-primary)] whitespace-nowrap">
                    {d.date}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[var(--text-secondary)] whitespace-nowrap">
                    {d.loginCount} login{d.loginCount === 1 ? '' : 's'} · {d.activeSessionMinutes}m
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[var(--text-primary)]">
                    {d.tasksAssigned}
                  </td>
                  <td className="px-3 py-2.5 min-w-[160px]">
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-emerald-500 font-mono font-semibold">
                        {d.tasksCompleted}/{d.tasksAssigned} done
                      </span>
                      <span className="text-[var(--text-muted)] font-mono">
                        {d.tasksInProgress} active
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${rate}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono">
                    <span
                      className={
                        d.tasksBlocked > 0
                          ? 'text-red-400 font-semibold'
                          : 'text-[var(--text-muted)]'
                      }
                    >
                      {d.tasksBlocked}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-brand-400 whitespace-nowrap">
                    {Math.round((d.minutesLogged / 60) * 10) / 10}h ({d.minutesLogged}m)
                  </td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {d.standupLogged ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                        <CheckCircle2 className="h-3 w-3" />
                        Logged
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                        <CalendarCheck2 className="h-3 w-3 opacity-50" />
                        —
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[var(--text-secondary)]">
                    {d.eventsCount}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}
