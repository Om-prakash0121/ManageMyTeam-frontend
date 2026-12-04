'use client';

import type { GalaxyNodeDto } from '@/contracts';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  FolderKanban,
  Info,
  Users,
  X,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useAnalyticsOverview } from '../../../shared/api/queries';
import { Badge } from '../../../shared/components/ui/badge';
import { Button } from '../../../shared/components/ui/button';
import { GlassCard } from '../../../shared/components/ui/glass-card';

const TeamProjectGalaxy3D = dynamic(
  () => import('../../../modules/galaxy-3d/TeamProjectGalaxy3D'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[380px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-sm text-[var(--text-muted)]">
        <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
        Loading projects and team...
      </div>
    ),
  },
);

export default function DashboardPage() {
  const { data: overview, isLoading } = useAnalyticsOverview();
  const [selectedNode, setSelectedNode] = useState<GalaxyNodeDto | null>(null);

  const kpis = overview?.kpis;
  const nodes = useMemo(() => overview?.galaxyNodes ?? [], [overview?.galaxyNodes]);

  const visibleNodes = useMemo(
    () =>
      nodes.filter(
        (n) =>
          n.type !== 'member' ||
          (n.subLabel ?? '').toUpperCase().replaceAll(' ', '_') !== 'SUPER_ADMIN',
      ),
    [nodes],
  );

  const visibleNodeMap = useMemo(
    () => new Map(visibleNodes.map((n) => [n.id, n])),
    [visibleNodes],
  );

  const scopeCounts = useMemo(() => {
    let projects = 0;
    let members = 0;
    for (const node of visibleNodes) {
      if (node.type === 'project') projects += 1;
      else members += 1;
    }
    return { projects, members };
  }, [visibleNodes]);

  const connectedNodes = useMemo(() => {
    if (!selectedNode) return [];
    const results = new Map<string, GalaxyNodeDto>();
    for (const id of selectedNode.connections) {
      const target = visibleNodeMap.get(id);
      if (target) results.set(target.id, target);
    }
    for (const candidate of visibleNodes) {
      if (candidate.connections.includes(selectedNode.id)) {
        results.set(candidate.id, candidate);
      }
    }
    return Array.from(results.values());
  }, [selectedNode, visibleNodes, visibleNodeMap]);

  return (
    <div className="space-y-3">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
            Overview
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Project progress, team assignments, and delivery metrics
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Link href="/tasks">
            <Button size="sm" variant="secondary">
              <Clock className="h-3.5 w-3.5" />
              <span>Tasks</span>
            </Button>
          </Link>
          <Link href="/projects">
            <Button size="sm" variant="primary">
              <FolderKanban className="h-3.5 w-3.5" />
              <span>Projects</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
              Active Projects
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-500/10 border border-brand-500/20 text-brand-400">
              <FolderKanban className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-1.5 text-xl font-bold text-[var(--text-primary)] font-mono tabular-nums">
            {isLoading ? '—' : kpis?.totalProjects ?? 0}
          </div>
          <div className="mt-0.5 text-xs text-brand-400">In delivery</div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
              Engineers
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-1.5 text-xl font-bold text-[var(--text-primary)] font-mono tabular-nums">
            {isLoading ? '—' : kpis?.activeMembers ?? 0}
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-xs text-emerald-400">
            <CheckCircle2 className="h-3 w-3" />
            <span>Assigned</span>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
              7d Completion
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-sky-500/10 border border-sky-500/20 text-sky-400">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-1.5 text-xl font-bold text-[var(--text-primary)] font-mono tabular-nums">
            {isLoading ? '—' : `${kpis?.completionRateWeek ?? 0}%`}
          </div>
          <div className="mt-0.5 text-xs text-sky-400">Velocity rate</div>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
              Top Streak
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Flame className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-1.5 text-xl font-bold text-[var(--text-primary)] font-mono tabular-nums">
            {isLoading ? '—' : `${kpis?.topStreak ?? 0}d`}
          </div>
          <div className="mt-0.5 text-xs text-amber-400">Consecutive days</div>
        </div>
      </div>

      {/* Projects & Team Cards + Simple Details Panel */}
      <div className="grid gap-3 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <TeamProjectGalaxy3D
            nodes={visibleNodes}
            selectedNodeId={selectedNode?.id ?? null}
            onNodeSelect={setSelectedNode}
          />
        </div>

        <GlassCard noPadding className="flex flex-col overflow-hidden rounded-xl">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-3.5 py-2.5">
            <div className="flex items-center gap-2">
              <Info className="h-4 w-4 text-brand-400" />
              <h2 className="text-xs font-semibold text-[var(--text-primary)] uppercase tracking-wider">
                Details
              </h2>
            </div>
            {selectedNode && (
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
                title="Clear Selection"
                aria-label="Clear Selection"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex-1 p-3.5 overflow-y-auto">
            {!selectedNode ? (
              <div className="py-10 text-center">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-brand-400">
                  <Info className="h-5 w-5" />
                </div>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Nothing Selected
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)] max-w-xs mx-auto">
                  Click any project or person on the left to view their task counts and assignments.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-semibold tracking-wider text-[var(--text-muted)]">
                    {selectedNode.type === 'project' ? 'Project' : 'Team Member'}
                  </span>
                  <Badge label={selectedNode.status} showDot />
                </div>

                <div>
                  <div className="text-sm font-semibold text-[var(--text-primary)] break-words leading-snug">
                    {selectedNode.label}
                  </div>
                  {selectedNode.subLabel && (
                    <div className="text-xs text-brand-400 font-medium mt-0.5">
                      {selectedNode.subLabel.replaceAll('_', ' ')}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 p-2.5">
                    <div className="text-[10px] font-semibold uppercase text-amber-500 tracking-wider">
                      Active Tasks
                    </div>
                    <div className="text-lg font-bold text-amber-500 font-mono tabular-nums mt-0.5">
                      {selectedNode.activeTasks}
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-2.5">
                    <div className="text-[10px] font-semibold uppercase text-emerald-500 tracking-wider">
                      Completed
                    </div>
                    <div className="text-lg font-bold text-emerald-500 font-mono tabular-nums mt-0.5">
                      {selectedNode.completedTasks}
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-[var(--border-muted)]">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
                    {selectedNode.type === 'project'
                      ? `Assigned Team (${connectedNodes.length})`
                      : `Projects (${connectedNodes.length})`}
                  </div>
                  {connectedNodes.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">None assigned</p>
                  ) : (
                    <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5">
                      {connectedNodes.map((conn) => (
                        <button
                          key={conn.id}
                          type="button"
                          onClick={() => setSelectedNode(conn)}
                          className="w-full flex items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-left text-xs hover:border-brand-500/40 transition"
                        >
                          <span className="truncate font-medium text-[var(--text-primary)]">
                            {conn.label}
                          </span>
                          <span className="shrink-0 text-[11px] text-[var(--text-muted)]">
                            {conn.activeTasks} active
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {selectedNode.type === 'project' && (
                  <Link
                    href={`/projects/${selectedNode.id}`}
                    className="flex w-full items-center justify-center gap-1.5 rounded-md bg-brand-500 hover:bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition"
                  >
                    <span>Open Project</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}

                {selectedNode.type === 'member' && (
                  <Link
                    href="/team"
                    className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
                  >
                    <span>View Team</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-[var(--border)] px-3.5 py-2.5 text-xs text-[var(--text-muted)] space-y-1">
            <div className="flex justify-between">
              <span>Projects</span>
              <span className="font-mono text-[var(--text-secondary)]">{scopeCounts.projects}</span>
            </div>
            <div className="flex justify-between">
              <span>Team Members</span>
              <span className="font-mono text-[var(--text-secondary)]">{scopeCounts.members}</span>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
