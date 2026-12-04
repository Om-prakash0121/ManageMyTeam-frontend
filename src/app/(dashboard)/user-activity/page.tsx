'use client';

import { AppModule } from '@/contracts';
import {
  Activity,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  LogIn,
  LogOut,
  Mail,
  Search,
  UserCheck,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  DailyProgressPanel,
  formatDateTime,
  formatDuration,
  SessionsPanel,
  TimelinePanel,
  WorkAttributionPanel,
} from '../../../modules/user-activity/components/UserActivityPanels';
import {
  useActivityUsers,
  useProjects,
  useUserActivity,
} from '../../../shared/api/queries';
import { ModuleGuard } from '../../../shared/components/layout/module-guard';
import { Avatar } from '../../../shared/components/ui/avatar';
import { GlassCard } from '../../../shared/components/ui/glass-card';

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

function formatRoleLabel(systemRole: string, companyRole?: string | null): string {
  const sys = systemRole.replaceAll('_', ' ').trim();
  const comp = (companyRole ?? '').replaceAll('_', ' ').trim();
  if (!comp || comp.toLowerCase() === sys.toLowerCase()) {
    return sys;
  }
  return `${sys} · ${comp}`;
}

export default function UserActivityPage() {
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [search, setSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [dateFrom, setDateFrom] = useState<string>(() => daysAgoIso(13));
  const [dateTo, setDateTo] = useState<string>(todayIso);
  const [projectId, setProjectId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'timeline' | 'sessions' | 'work' | 'daily'>('timeline');

  const { data: users = [], isLoading: usersLoading } = useActivityUsers();
  const { data: projectsData } = useProjects();

  const filteredUsers = useMemo(() => {
    if (!search.trim()) return users;
    const q = search.toLowerCase();
    return users.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.systemRole.toLowerCase().includes(q) ||
        (u.companyRole ?? '').toLowerCase().includes(q),
    );
  }, [users, search]);

  useEffect(() => {
    if (users.length > 0 && (!selectedUserId || !users.some((u) => u.userId === selectedUserId))) {
      setSelectedUserId(users[0]!.userId);
    }
  }, [users, selectedUserId]);

  const { data: overview, isLoading: overviewLoading } = useUserActivity(
    selectedUserId || undefined,
    {
      dateFrom,
      dateTo,
      projectId: projectId || undefined,
    },
  );

  const projects = projectsData?.items ?? [];

  const applyPreset = (daysBack: number) => {
    setDateFrom(daysAgoIso(daysBack));
    setDateTo(todayIso);
  };

  return (
    <ModuleGuard module={AppModule.USER_ACTIVITY}>
      <div className="space-y-3">
        {/* Header & Filter Toolbar */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-brand-500/25 bg-brand-500/10 text-brand-400">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-[var(--text-primary)] tracking-tight leading-tight">
                User Activity Tracker
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Session telemetry, task attribution, daily progress, and end-to-end audit stream
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-0.5 text-xs shadow-sm2">
              {[
                { label: 'Today', days: 0 },
                { label: '7D', days: 6 },
                { label: '14D', days: 13 },
                { label: '30D', days: 29 },
              ].map((preset) => {
                const isSelected = dateFrom === daysAgoIso(preset.days) && dateTo === todayIso;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset.days)}
                    className={`rounded-md px-2.5 py-1 font-medium transition ${
                      isSelected
                        ? 'bg-brand-500 text-white shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs shadow-sm2">
              <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="bg-transparent text-[var(--text-primary)] font-mono text-[11px] outline-none"
                aria-label="Date from"
              />
              <span className="text-[var(--text-muted)]">→</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="bg-transparent text-[var(--text-primary)] font-mono text-[11px] outline-none"
                aria-label="Date to"
              />
            </div>

            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-brand-500 shadow-sm2"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Two-Column Directory + Detail Workspace */}
        <div className="grid gap-3 lg:grid-cols-12 items-start">
          {/* Left User Directory */}
          <div className="lg:col-span-4 xl:col-span-3">
            <GlassCard noPadding className="overflow-hidden">
              <div className="border-b border-[var(--border)] p-2.5 space-y-2 bg-[var(--bg-surface)]">
                <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-primary)]">
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-brand-400" />
                    Users ({users.length})
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-semibold text-emerald-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    {users.filter((u) => u.isOnline).length} online
                  </span>
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search user name or role..."
                    className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] pl-8 pr-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div className="max-h-[600px] overflow-y-auto divide-y divide-[var(--border-muted)]">
                {usersLoading ? (
                  <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                    Loading users...
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                    No users match your search.
                  </div>
                ) : (
                  filteredUsers.map((u) => {
                    const isSelected = u.userId === selectedUserId;
                    const roleSummary = formatRoleLabel(u.systemRole, u.companyRole);
                    return (
                      <button
                        key={u.userId}
                        type="button"
                        onClick={() => setSelectedUserId(u.userId)}
                        className={`w-full text-left px-3 py-2.5 flex items-center gap-2.5 transition ${
                          isSelected
                            ? 'bg-brand-500/10 border-l-[3px] border-l-brand-500'
                            : 'hover:bg-[var(--bg-hover)]/70 border-l-[3px] border-l-transparent'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <Avatar name={u.fullName} color={u.avatarColor} size="sm" />
                          <span
                            className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--bg-surface)] ${
                              u.isOnline ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                            title={u.isOnline ? 'Online' : 'Offline'}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                              {u.fullName}
                            </span>
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-mono font-medium ${
                                u.openTasksCount > 0
                                  ? 'bg-amber-500/10 text-amber-500 border border-amber-500/25'
                                  : 'bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                              }`}
                            >
                              {u.openTasksCount} open
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                            {roleSummary}
                          </div>
                          <div className="mt-1 text-[10px] text-[var(--text-muted)] font-mono truncate">
                            {u.lastLoginAt ? `Last in ${formatDateTime(u.lastLoginAt)}` : 'No login yet'}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </GlassCard>
          </div>

          {/* Right Detailed Activity View */}
          <div className="lg:col-span-8 xl:col-span-9 space-y-3">
            {overviewLoading || !overview ? (
              <GlassCard className="py-12 text-center text-sm text-[var(--text-muted)]">
                {overviewLoading
                  ? 'Loading user telemetry...'
                  : 'Select a user from the directory to inspect end-to-end activity.'}
              </GlassCard>
            ) : (
              <>
                {/* Selected User Summary Banner */}
                <GlassCard noPadding className="overflow-hidden">
                  <div className="h-0.5 w-full bg-gradient-to-r from-[#2563eb] via-[#0ea5e9] to-[#14b8a6]" />
                  <div className="p-3 sm:p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        name={overview.user.fullName}
                        color={overview.user.avatarColor}
                        size="md"
                      />
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base font-semibold text-[var(--text-primary)] truncate">
                            {overview.user.fullName}
                          </h2>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              overview.user.isOnline
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                                : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                overview.user.isOnline ? 'bg-emerald-500' : 'bg-slate-400'
                              }`}
                            />
                            {overview.user.isOnline ? 'Online' : 'Offline'}
                          </span>
                          <span className="rounded border border-brand-500/25 bg-brand-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-400">
                            {formatRoleLabel(overview.user.systemRole, overview.user.companyRole)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] flex-wrap">
                          <span className="inline-flex items-center gap-1 font-mono truncate">
                            <Mail className="h-3 w-3 shrink-0" />
                            {overview.user.email}
                          </span>
                          {overview.user.department && (
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="h-3 w-3 shrink-0" />
                              {overview.user.department}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0">
                      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5">
                        <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          <LogIn className="h-3 w-3 text-emerald-500" />
                          Last Login
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap">
                          {formatDateTime(overview.kpis.lastLoginAt)}
                        </div>
                      </div>

                      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5">
                        <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                          <LogOut className="h-3 w-3 text-[var(--text-muted)]" />
                          Last Logout
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-medium text-[var(--text-secondary)] whitespace-nowrap">
                          {formatDateTime(overview.kpis.lastLogoutAt)}
                        </div>
                      </div>
                    </div>
                  </div>
                </GlassCard>

                {/* KPI Cards */}
                <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5">
                  <GlassCard className="p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Sessions
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-500 border border-sky-500/20">
                        <LogIn className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <span className="text-2xl font-bold font-mono tabular-nums text-[var(--text-primary)]">
                        {overview.kpis.totalSessions}
                      </span>
                      <span className="text-[11px] text-sky-500 font-mono font-medium">
                        {formatDuration(overview.kpis.totalActiveMinutes * 60)} active
                      </span>
                    </div>
                  </GlassCard>

                  <GlassCard className="p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Assigned Work
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-500/10 text-brand-400 border border-brand-500/20">
                        <ClipboardList className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <span className="text-2xl font-bold font-mono tabular-nums text-[var(--text-primary)]">
                        {overview.kpis.assignedToCount}
                      </span>
                      <span className="text-[11px] text-brand-400 font-mono font-medium">
                        {overview.kpis.assignedToCompleted} completed
                      </span>
                    </div>
                  </GlassCard>

                  <GlassCard className="p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Completion
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <span className="text-2xl font-bold font-mono tabular-nums text-emerald-500">
                        {overview.kpis.completionRate}%
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">Window rate</span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${Math.min(100, Math.max(0, overview.kpis.completionRate))}%` }}
                      />
                    </div>
                  </GlassCard>

                  <GlassCard className="p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                        Delegated
                      </span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20">
                        <UserCheck className="h-3.5 w-3.5" />
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between gap-2">
                      <span className="text-2xl font-bold font-mono tabular-nums text-[var(--text-primary)]">
                        {overview.kpis.assignedByCount}
                      </span>
                      <span className="text-[11px] text-amber-500 font-medium">
                        Assigned by user
                      </span>
                    </div>
                  </GlassCard>
                </div>

                {/* Activity Sub-Tabs */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-1">
                  {[
                    {
                      id: 'timeline',
                      label: 'End-to-End Timeline',
                      count: overview.timeline.length,
                      icon: Activity,
                    },
                    {
                      id: 'sessions',
                      label: 'Login & Logout',
                      count: overview.sessions.length,
                      icon: Clock,
                    },
                    {
                      id: 'work',
                      label: 'Work & Attribution',
                      count: overview.assignedToUser.length + overview.assignedByUser.length,
                      icon: ClipboardList,
                    },
                    {
                      id: 'daily',
                      label: 'Daily Work Progress',
                      count: null,
                      icon: BarChart3,
                    },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id as typeof activeTab)}
                        className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm2 border border-[var(--border)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-transparent'
                        }`}
                      >
                        <Icon className={`h-3.5 w-3.5 ${active ? 'text-brand-400' : ''}`} />
                        <span>{tab.label}</span>
                        {tab.count !== null && (
                          <span
                            className={`rounded-full px-1.5 py-0.2 text-[10px] font-mono font-semibold ${
                              active
                                ? 'bg-brand-500/15 text-brand-400'
                                : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                            }`}
                          >
                            {tab.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {activeTab === 'timeline' && <TimelinePanel items={overview.timeline} />}
                {activeTab === 'sessions' && <SessionsPanel sessions={overview.sessions} />}
                {activeTab === 'work' && (
                  <WorkAttributionPanel
                    assignedToUser={overview.assignedToUser}
                    assignedByUser={overview.assignedByUser}
                    userName={overview.user.fullName}
                  />
                )}
                {activeTab === 'daily' && <DailyProgressPanel rows={overview.dailyProgress} />}
              </>
            )}
          </div>
        </div>
      </div>
    </ModuleGuard>
  );
}
