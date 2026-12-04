'use client';

import { Activity, Award, CheckCircle2, Flame, TrendingUp, Zap } from 'lucide-react';
import dynamic from 'next/dynamic';
import { AppModule } from '@/contracts';
import { useAnalyticsOverview } from '../../../shared/api/queries';
import { Avatar } from '../../../shared/components/ui/avatar';
import { GlassCard } from '../../../shared/components/ui/glass-card';
import { ModuleGuard } from '../../../shared/components/layout/module-guard';

const AnalyticsLandscape3D = dynamic(
  () => import('../../../modules/galaxy-3d/AnalyticsLandscape3D'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[220px] sm:h-[260px] lg:h-[300px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-sm text-[var(--text-muted)]">
        <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
        Loading velocity landscape...
      </div>
    ),
  },
);

export default function AnalyticsPage() {
  const { data: overview, isLoading } = useAnalyticsOverview();
  const kpis = overview?.kpis;
  const scores = overview?.memberScores ?? [];
  const snapshots = overview?.dailySnapshots ?? [];

  return (
    <ModuleGuard module={AppModule.ANALYTICS}>
      <div className="space-y-3">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
          Analytics
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-0.5">
          CQRS pre-aggregated metrics updated asynchronously by domain events
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Tasks Assigned (7d)
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-500/10 border border-brand-500/20 text-brand-400">
              <Zap className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-1.5 text-xl font-bold text-[var(--text-primary)] font-mono tabular-nums">
            {isLoading ? '—' : kpis?.totalTasksWeek ?? 0}
          </div>
          <div className="mt-0.5 text-xs text-brand-400">New sprint tasks</div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Completed (7d)
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-1.5 text-xl font-bold text-emerald-400 font-mono tabular-nums">
            {isLoading ? '—' : kpis?.completedTasksWeek ?? 0}
          </div>
          <div className="mt-0.5 text-xs text-emerald-400">Shipped</div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Avg Daily Velocity
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-1.5 text-xl font-bold text-sky-300 font-mono tabular-nums">
            {isLoading ? '—' : kpis?.avgVelocity ?? 0}
            <span className="text-xs font-sans font-normal text-[var(--text-muted)] ml-1">/day</span>
          </div>
          <div className="mt-0.5 text-xs text-sky-400">Throughput</div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Completion Rate
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-violet-500/10 border border-violet-500/20 text-violet-400">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-1.5 text-xl font-bold text-violet-300 font-mono tabular-nums">
            {isLoading ? '—' : `${kpis?.completionRateWeek ?? 0}%`}
          </div>
          <div className="mt-0.5 text-xs text-violet-400">Efficiency</div>
        </div>
      </div>

      {/* 3D Landscape */}
      <AnalyticsLandscape3D snapshots={snapshots} />

      {/* Leaderboard & Streaks */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] overflow-hidden shadow-card">
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Engineering Leaderboard
            </h2>
          </div>
          <span className="text-xs text-[var(--text-muted)]">{scores.length} contributors</span>
        </div>

        {scores.length === 0 ? (
          <div className="py-12 text-center text-sm text-[var(--text-muted)]">
            No completion scores recorded yet. Complete tasks to appear on the leaderboard.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-muted)]">
            {scores.map((s, idx) => {
              const rankMedal =
                idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;

              return (
                <div
                  key={s.memberId}
                  className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[var(--bg-hover)] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-center text-xs font-bold text-[var(--text-muted)] font-mono shrink-0">
                      {rankMedal}
                    </span>
                    <Avatar name={s.fullName} color={s.avatarColor} size="sm" />
                    <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {s.fullName}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs shrink-0">
                    <span className="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-400 font-semibold font-mono text-xs">
                      {s.completedCount} done
                    </span>
                    <span className="flex items-center gap-1 rounded-md border border-amber-500/20 bg-amber-500/10 px-2.5 py-0.5 text-amber-400 font-bold font-mono text-xs">
                      <Flame className="h-3 w-3 fill-amber-400" />
                      {s.currentStreak}d
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
    </ModuleGuard>
  );
}
