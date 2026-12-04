'use client';

import type { DailySnapshotDto, GalaxyNodeDto, MemberScoreDto } from '@/contracts';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  FolderKanban,
  GripVertical,
  Maximize2,
  Minimize2,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';

export interface TeamProjectGalaxy3DProps {
  nodes: GalaxyNodeDto[];
  selectedNodeId?: string | null;
  onNodeSelect?: (node: GalaxyNodeDto | null) => void;
  memberScores?: MemberScoreDto[];
  dailySnapshots?: DailySnapshotDto[];
}

function getInitials(label: string): string {
  return (
    label
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'U'
  );
}

function formatRole(subLabel?: string | null): string {
  if (!subLabel) return '';
  return subLabel
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Simple, clean Projects & Team overview cards.
 */
export function TeamProjectGalaxy3D({
  nodes,
  selectedNodeId,
  onNodeSelect,
}: TeamProjectGalaxy3DProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showEscHint, setShowEscHint] = useState(false);

  const [projectOrder, setProjectOrder] = useState<string[]>([]);
  const [draggingProjectId, setDraggingProjectId] = useState<string | null>(null);
  const [dragOverProjectId, setDragOverProjectId] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [isFullscreen]);

  useEffect(() => {
    if (!isFullscreen) {
      setShowEscHint(false);
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    setShowEscHint(true);
    const timer = window.setTimeout(() => setShowEscHint(false), 4500);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

  // Exclude SUPER_ADMIN
  const safeNodes = useMemo(
    () =>
      nodes.filter(
        (n) =>
          n.type !== 'member' ||
          (n.subLabel ?? '').toUpperCase().replaceAll(' ', '_') !== 'SUPER_ADMIN',
      ),
    [nodes],
  );

  const nodeMap = useMemo(() => new Map(safeNodes.map((n) => [n.id, n])), [safeNodes]);

  const rawProjects = useMemo(
    () => safeNodes.filter((n) => n.type === 'project'),
    [safeNodes],
  );

  const rawMembers = useMemo(
    () => safeNodes.filter((n) => n.type === 'member'),
    [safeNodes],
  );

  const orderedProjects = useMemo(() => {
    if (projectOrder.length === 0) return rawProjects;
    const rank = new Map(projectOrder.map((id, idx) => [id, idx]));
    return [...rawProjects].sort((a, b) => {
      const ra = rank.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const rb = rank.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      if (ra !== rb) return ra - rb;
      return a.label.localeCompare(b.label);
    });
  }, [rawProjects, projectOrder]);

  const { projectToMembers, unassignedMembers } = useMemo(() => {
    const p2m = new Map<string, GalaxyNodeDto[]>();
    const assignedMemberIds = new Set<string>();

    for (const p of orderedProjects) p2m.set(p.id, []);

    const linkedPairs = new Set<string>();
    for (const node of safeNodes) {
      for (const targetId of node.connections) {
        const target = nodeMap.get(targetId);
        if (!target) continue;
        if (node.type === 'project' && target.type === 'member') {
          linkedPairs.add(`${node.id}::${target.id}`);
        } else if (node.type === 'member' && target.type === 'project') {
          linkedPairs.add(`${target.id}::${node.id}`);
        }
      }
    }

    for (const pair of linkedPairs) {
      const [projectId, memberId] = pair.split('::');
      const project = nodeMap.get(projectId);
      const member = nodeMap.get(memberId);
      if (project && member) {
        p2m.get(project.id)?.push(member);
        assignedMemberIds.add(member.id);
      }
    }

    for (const [, list] of p2m) {
      list.sort((a, b) => b.activeTasks - a.activeTasks || a.label.localeCompare(b.label));
    }

    const unassigned = rawMembers.filter((m) => !assignedMemberIds.has(m.id));
    return { projectToMembers: p2m, unassignedMembers: unassigned };
  }, [safeNodes, nodeMap, orderedProjects, rawMembers]);

  const handleProjectDrop = useCallback(
    (targetProjectId: string) => {
      if (!draggingProjectId || draggingProjectId === targetProjectId) {
        setDraggingProjectId(null);
        setDragOverProjectId(null);
        return;
      }
      const currentIds = orderedProjects.map((p) => p.id);
      const fromIndex = currentIds.indexOf(draggingProjectId);
      const toIndex = currentIds.indexOf(targetProjectId);
      if (fromIndex === -1 || toIndex === -1) {
        setDraggingProjectId(null);
        setDragOverProjectId(null);
        return;
      }
      const next = [...currentIds];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      setProjectOrder(next);
      setDraggingProjectId(null);
      setDragOverProjectId(null);
    },
    [draggingProjectId, orderedProjects],
  );

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-[9999] flex flex-col bg-[var(--bg-surface)] overflow-hidden shadow-2xl'
          : 'relative flex flex-col rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-card overflow-hidden'
      }
    >
      {/* Fullscreen Exit Alert */}
      <AnimatePresence>
        {isFullscreen && showEscHint && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto fixed top-3 left-1/2 -translate-x-1/2 z-[10000] flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg-surface)]/95 px-4 py-1.5 shadow-xl backdrop-blur-md text-xs font-medium text-[var(--text-primary)]"
          >
            <span>Press</span>
            <kbd className="rounded border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-semibold">
              Esc
            </kbd>
            <span className="text-[var(--text-secondary)]">to exit full screen</span>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="ml-1 rounded-full p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
              aria-label="Exit full screen"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Simple Header */}
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-500/10 border border-brand-500/20 text-brand-500">
            <FolderKanban className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Projects &amp; Team
            </h2>
            <p className="text-xs text-[var(--text-muted)] truncate">
              Click any project or person to see task details
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {projectOrder.length > 0 && (
            <button
              type="button"
              onClick={() => setProjectOrder([])}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
              title="Reset card order"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
            title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Full Screen'}
            aria-label={isFullscreen ? 'Exit Full Screen' : 'Full Screen'}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {orderedProjects.length === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center text-center">
            <FolderKanban className="h-8 w-8 text-[var(--text-muted)] mb-2 opacity-60" />
            <p className="text-sm font-medium text-[var(--text-primary)]">No projects yet</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Create a project to see team assignments and task progress here.
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-4 ${
              isFullscreen
                ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
                : 'grid-cols-1 md:grid-cols-2'
            }`}
          >
            {orderedProjects.map((project) => {
              const members = projectToMembers.get(project.id) ?? [];
              const totalTasks = project.activeTasks + project.completedTasks;
              const progressPct =
                totalTasks > 0 ? Math.round((project.completedTasks / totalTasks) * 100) : 0;
              const isSelected = selectedNodeId === project.id;
              const isDragOver =
                dragOverProjectId === project.id && draggingProjectId !== project.id;

              return (
                <div
                  key={project.id}
                  draggable
                  onDragStart={() => setDraggingProjectId(project.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverProjectId !== project.id) setDragOverProjectId(project.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverProjectId === project.id) setDragOverProjectId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleProjectDrop(project.id);
                  }}
                  onDragEnd={() => {
                    setDraggingProjectId(null);
                    setDragOverProjectId(null);
                  }}
                  onClick={() => onNodeSelect?.(project)}
                  className={`group flex flex-col justify-between rounded-xl border p-4 transition cursor-pointer ${
                    isSelected
                      ? 'border-brand-500 bg-brand-500/[0.04] ring-2 ring-brand-500/20'
                      : isDragOver
                        ? 'border-brand-400 border-dashed bg-brand-500/[0.03]'
                        : 'border-[var(--border)] bg-[var(--bg-elevated)]/40 hover:border-brand-500/40 hover:bg-[var(--bg-elevated)]/70'
                  } ${draggingProjectId === project.id ? 'opacity-60' : ''}`}
                >
                  <div>
                    {/* Project Title Row */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          className="mt-0.5 text-[var(--text-muted)] opacity-40 group-hover:opacity-100 cursor-grab active:cursor-grabbing transition"
                          title="Drag to reorder"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-[var(--text-primary)] leading-snug break-words">
                            {project.label}
                          </h3>
                          <span className="mt-1 inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: project.color || '#10b981' }}
                            />
                            {formatRole(project.status)}
                          </span>
                        </div>
                      </div>

                      <Link
                        href={`/projects/${project.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-brand-500/40 hover:text-brand-500 transition"
                      >
                        <span>Open</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>

                    {/* Task Progress */}
                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-secondary)]">
                          <strong className="font-semibold text-amber-500">
                            {project.activeTasks}
                          </strong>{' '}
                          active ·{' '}
                          <strong className="font-semibold text-emerald-500">
                            {project.completedTasks}
                          </strong>{' '}
                          completed
                        </span>
                        <span className="font-medium text-[var(--text-muted)]">
                          {progressPct}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)] border border-[var(--border-muted)]">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Team Members List */}
                  <div className="mt-4 pt-3 border-t border-[var(--border-muted)]">
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-2">
                      <span className="font-medium flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5" />
                        Team ({members.length})
                      </span>
                    </div>

                    {members.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)] py-1">
                        No team members assigned
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {members.map((member) => {
                          const memberSelected = selectedNodeId === member.id;
                          return (
                            <button
                              key={member.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onNodeSelect?.(member);
                              }}
                              className={`w-full flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                                memberSelected
                                  ? 'border-brand-500 bg-brand-500/10'
                                  : 'border-[var(--border)] bg-[var(--bg-surface)] hover:border-brand-500/40'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                                  style={{ backgroundColor: member.color || '#6366f1' }}
                                >
                                  {getInitials(member.label)}
                                </span>
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                                    {member.label}
                                  </div>
                                  {member.subLabel && (
                                    <div className="truncate text-[11px] text-[var(--text-muted)]">
                                      {formatRole(member.subLabel)}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="shrink-0 text-[11px] text-[var(--text-muted)]">
                                {member.activeTasks > 0 ? (
                                  <span className="rounded-full bg-amber-500/12 px-2 py-0.5 font-medium text-amber-500">
                                    {member.activeTasks} active
                                  </span>
                                ) : member.completedTasks > 0 ? (
                                  <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 font-medium text-emerald-500">
                                    {member.completedTasks} done
                                  </span>
                                ) : (
                                  <span>Idle</span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Unassigned Team Members (only shown if any exist) */}
        {unassignedMembers.length > 0 && (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/35 p-3.5">
            <div className="text-xs font-medium text-[var(--text-muted)] mb-2">
              Unassigned Team Members ({unassignedMembers.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {unassignedMembers.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => onNodeSelect?.(member)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                    selectedNodeId === member.id
                      ? 'border-brand-500 bg-brand-500/10'
                      : 'border-[var(--border)] bg-[var(--bg-surface)] hover:border-brand-500/40'
                  }`}
                >
                  <span
                    className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{ backgroundColor: member.color || '#6366f1' }}
                  >
                    {getInitials(member.label)}
                  </span>
                  <span className="font-medium text-[var(--text-primary)]">{member.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default TeamProjectGalaxy3D;
