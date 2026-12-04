'use client';

import {
  Permission,
  ProjectRole,
  SystemRole,
  type TaskDto,
  TaskPriority,
  TaskStatus,
} from '@/contracts';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  FolderKanban,
  LayoutGrid,
  LayoutList,
  MessageSquarePlus,
  Plus,
} from 'lucide-react';
import { Fragment, useCallback, useMemo, useState } from 'react';
import { CreateTaskModal } from '../../../modules/tasks/components/CreateTaskModal';
import { StandupModal } from '../../../modules/tasks/components/StandupModal';
import { TaskStatusModal } from '../../../modules/tasks/components/TaskStatusModal';
import {
  useMyTodayTasks,
  useProjects,
  useStreak,
  useTasks,
} from '../../../shared/api/queries';
import { Badge } from '../../../shared/components/ui/badge';
import { Button } from '../../../shared/components/ui/button';
import { SearchableProjectSelect } from '../../../shared/components/ui/searchable-project-select';
import { useAuthStore } from '../../../shared/stores/auth.store';

const KANBAN_COLUMNS: Array<{ status: TaskStatus; label: string; dot: string }> = [
  { status: TaskStatus.TODO, label: 'To Do', dot: 'bg-slate-400' },
  { status: TaskStatus.IN_PROGRESS, label: 'In Progress', dot: 'bg-amber-400' },
  { status: TaskStatus.IN_REVIEW, label: 'In Review', dot: 'bg-sky-400' },
  { status: TaskStatus.DONE, label: 'Completed', dot: 'bg-emerald-400' },
];

interface ProjectGroup {
  projectId: string;
  projectName: string;
  projectCode?: string;
  tasks: TaskDto[];
}

export default function TasksPage() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const [projectId, setProjectId] = useState('');
  const [taskDate, setTaskDate] = useState(todayIso);
  const [viewScope, setViewScope] = useState<'all' | 'my-today'>('all');
  const [viewFormat, setViewFormat] = useState<'board' | 'list'>('board');
  const [mobileActiveColumn, setMobileActiveColumn] = useState<TaskStatus | 'ALL'>('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [standupOpen, setStandupOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskDto | null>(null);

  const { data: projectsData } = useProjects();
  const { data: tasksData, isLoading } = useTasks({
    projectId: projectId || undefined,
    taskDate: taskDate || undefined,
  });
  const { data: myTodayTasks } = useMyTodayTasks();
  const { data: streak } = useStreak(profile?.id);

  // Unfiltered task list for detecting all involved projects and task counts
  const { data: allTasksSummaryData } = useTasks({
    taskDate: taskDate || undefined,
  });

  const projectsList = useMemo(() => projectsData?.items ?? [], [projectsData?.items]);
  const projectMap = useMemo(
    () => new Map(projectsList.map((p) => [p.id, p])),
    [projectsList],
  );

  const allTasksForDate = useMemo(() => {
    const raw = allTasksSummaryData?.items ?? tasksData?.items ?? [];
    if (!projectsData) return raw;
    return raw.filter((t) => projectMap.has(t.projectId));
  }, [allTasksSummaryData?.items, tasksData?.items, projectsData, projectMap]);

  const myTodayFiltered = useMemo(() => {
    const raw = myTodayTasks ?? [];
    if (!projectsData) return raw;
    return raw.filter((t) => projectMap.has(t.projectId));
  }, [myTodayTasks, projectsData, projectMap]);

  const scopeRawTasks = useMemo(() => {
    const raw = viewScope === 'my-today' ? myTodayFiltered : tasksData?.items ?? [];
    if (!projectsData) return raw;
    return raw.filter((t) => projectMap.has(t.projectId));
  }, [viewScope, myTodayFiltered, tasksData?.items, projectsData, projectMap]);

  const displayedTasks = useMemo(() => {
    if (!projectId) return scopeRawTasks;
    return scopeRawTasks.filter((t) => t.projectId === projectId);
  }, [scopeRawTasks, projectId]);

  const allTasksCount = useMemo(() => {
    if (!projectId) return allTasksForDate.length;
    return allTasksForDate.filter((t) => t.projectId === projectId).length;
  }, [allTasksForDate, projectId]);

  const myTodayCount = useMemo(() => {
    if (!projectId) return myTodayFiltered.length;
    return myTodayFiltered.filter((t) => t.projectId === projectId).length;
  }, [myTodayFiltered, projectId]);

  // Only list real projects returned from the DB (GET /projects)
  const detectedProjectTabs = useMemo(() => {
    const sourceTasks = viewScope === 'my-today' ? myTodayFiltered : allTasksForDate;

    const counts = new Map<string, number>();
    for (const t of sourceTasks) {
      counts.set(t.projectId, (counts.get(t.projectId) ?? 0) + 1);
    }

    return projectsList.map((p) => ({
      id: p.id,
      name: p.name,
      code: p.code,
      count: counts.get(p.id) ?? 0,
    }));
  }, [viewScope, myTodayFiltered, allTasksForDate, projectsList]);

  const allProjectsTaskCount = useMemo(
    () => detectedProjectTabs.reduce((s, p) => s + p.count, 0),
    [detectedProjectTabs],
  );

  const groupTasksByProject = useCallback(
    (tasks: TaskDto[]): ProjectGroup[] => {
      const groups = new Map<string, ProjectGroup>();
      for (const task of tasks) {
        const existing = groups.get(task.projectId);
        if (existing) {
          existing.tasks.push(task);
        } else {
          const proj = projectMap.get(task.projectId);
          groups.set(task.projectId, {
            projectId: task.projectId,
            projectName: task.projectName ?? proj?.name ?? 'Project',
            projectCode: proj?.code,
            tasks: [task],
          });
        }
      }
      return Array.from(groups.values());
    },
    [projectMap],
  );

  const listProjectGroups = useMemo(
    () => groupTasksByProject(displayedTasks),
    [displayedTasks, groupTasksByProject],
  );

  const isDeveloper = user?.systemRole === SystemRole.DEVELOPER;
  const isAnyTechLead = projectsList.some((p) =>
    p.members?.some(
      (m) =>
        (m.memberId === profile?.id || (user?.email && m.email === user.email)) &&
        m.projectRole === ProjectRole.TECH_LEAD,
    ),
  );
  const canAssignTask =
    !isDeveloper && (hasPermission(Permission.task_assign) || isAnyTechLead);
  const canCreateStandup =
    hasPermission(Permission.standup_write) && !isDeveloper;

  return (
    <div
      className={
        viewFormat === 'board'
          ? 'flex flex-col gap-3 xl:h-[calc(100dvh-4.5rem)] xl:overflow-hidden'
          : 'space-y-3'
      }
    >
      {/* Header */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
            Daily Tasks
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Project-wise tasks assigned across your projects
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap self-start sm:self-auto">
          {/* View Format Toggle: Board vs List */}
          <div className="flex items-center rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5">
            <button
              onClick={() => setViewFormat('board')}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
                viewFormat === 'board'
                  ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              title="Board Kanban View"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Board</span>
            </button>
            <button
              onClick={() => setViewFormat('list')}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
                viewFormat === 'list'
                  ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              title="List Table View"
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
          </div>

          {streak && (
            <div className="flex items-center gap-1 rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-400">
              <Flame className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
              <span>{streak.currentStreak}d Streak</span>
            </div>
          )}

          {canCreateStandup && (
            <Button variant="secondary" size="sm" onClick={() => setStandupOpen(true)}>
              <MessageSquarePlus className="h-3 w-3" />
              <span>Standup</span>
            </Button>
          )}

          {canAssignTask && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3 w-3" />
              <span>Assign Task</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="shrink-0 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="flex rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5">
          <button
            onClick={() => setViewScope('all')}
            className={`flex-1 sm:flex-initial rounded px-3 py-1 text-xs font-medium transition ${
              viewScope === 'all'
                ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            All Tasks ({allTasksCount})
          </button>
          <button
            onClick={() => setViewScope('my-today')}
            className={`flex-1 sm:flex-initial rounded px-3 py-1 text-xs font-medium transition ${
              viewScope === 'my-today'
                ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            My Today ({myTodayCount})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-1">
          <SearchableProjectSelect
            value={projectId}
            onChange={setProjectId}
            options={detectedProjectTabs}
            allOptionLabel={`All Projects (${projectsList.length} projects · ${allProjectsTaskCount} tasks)`}
            ariaLabel="Filter tasks by project"
            className="flex-1 sm:max-w-xs"
          />

          {viewScope === 'all' && (
            <>
              <div className="flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]">
                <Calendar className="h-3 w-3 text-[var(--text-muted)]" />
                <input
                  type="date"
                  value={taskDate}
                  onChange={(e) => setTaskDate(e.target.value)}
                  className="bg-transparent text-[var(--text-secondary)] outline-none text-xs"
                />
              </div>
              {taskDate !== todayIso && (
                <button
                  type="button"
                  onClick={() => setTaskDate(todayIso)}
                  className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
                >
                  Today
                </button>
              )}
              {taskDate && (
                <button
                  type="button"
                  onClick={() => setTaskDate('')}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  All Dates
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-8 text-sm text-[var(--text-muted)]">
          <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
          Loading tasks...
        </div>
      ) : viewFormat === 'list' ? (
        /* ======================== PROJECT-WISE LIST VIEW ======================== */
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Task</th>
                  <th className="px-4 py-3 font-medium">Priority</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Est / Checklist</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-muted)]">
                {listProjectGroups.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-xs text-[var(--text-muted)]">
                      No tasks found.
                    </td>
                  </tr>
                ) : (
                  listProjectGroups.map((group) => (
                    <Fragment key={group.projectId}>
                      {!projectId && listProjectGroups.length > 1 && (
                        <tr className="bg-[var(--bg-elevated)]/65">
                          <td
                            colSpan={7}
                            className="px-4 py-2 text-[11px] font-semibold text-[var(--text-primary)]"
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <FolderKanban className="h-3.5 w-3.5 text-brand-500" />
                              <span>{group.projectName}</span>
                              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                ({group.tasks.length})
                              </span>
                            </span>
                          </td>
                        </tr>
                      )}
                      {group.tasks.map((task) => {
                        const completedChecklist = task.checklist.filter((i) => i.completed).length;

                        return (
                          <tr
                            key={task.id}
                            onClick={() => setSelectedTask(task)}
                            className="hover:bg-[var(--bg-hover)] transition-colors duration-100 cursor-pointer group"
                          >
                            {/* Project */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 rounded border border-[var(--brand-border)] bg-[var(--brand-muted)] px-2 py-0.5 text-[10px] font-semibold text-brand-500">
                                <FolderKanban className="h-3 w-3" />
                                <span>{group.projectName}</span>
                              </span>
                            </td>

                            {/* Title & Description */}
                            <td className="px-4 py-3">
                              <div className="font-medium text-[var(--text-primary)] text-xs group-hover:text-brand-400 transition-colors">
                                {task.title}
                              </div>
                              {task.description && (
                                <div className="text-[11px] text-[var(--text-muted)] line-clamp-1 max-w-md mt-0.5">
                                  {task.description}
                                </div>
                              )}
                            </td>

                            {/* Priority */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <Badge label={task.priority} />
                            </td>

                            {/* Status */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <Badge label={task.status} showDot />
                            </td>

                            {/* Estimate & Checklist */}
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
                                {task.estimatedMinutes != null ? (
                                  <span className="flex items-center gap-1 font-mono">
                                    <Clock className="h-3 w-3" />
                                    {task.estimatedMinutes}m
                                  </span>
                                ) : (
                                  <span>—</span>
                                )}
                                {task.checklist.length > 0 && (
                                  <span className="flex items-center gap-1 text-brand-400">
                                    <CheckCircle2 className="h-3 w-3" />
                                    {completedChecklist}/{task.checklist.length}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Task Date */}
                            <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-[var(--text-muted)]">
                              {task.taskDate}
                            </td>

                            {/* Quick Move */}
                            <td className="px-4 py-3 text-right whitespace-nowrap">
                              <span className="rounded border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-secondary)] group-hover:border-brand-500/30 group-hover:text-brand-400 transition">
                                Move →
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ======================== PROJECT-WISE KANBAN BOARD VIEW ======================== */
        <>
          {/* Mobile Column Tab Switcher */}
          <div className="shrink-0 flex md:hidden items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
            <button
              onClick={() => setMobileActiveColumn('ALL')}
              className={`whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition ${
                mobileActiveColumn === 'ALL'
                  ? 'bg-[var(--bg-active)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                  : 'text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border)]'
              }`}
            >
              All ({displayedTasks.length})
            </button>
            {KANBAN_COLUMNS.map((col) => {
              const count = displayedTasks.filter((t) => t.status === col.status).length;
              return (
                <button
                  key={col.status}
                  onClick={() => setMobileActiveColumn(col.status)}
                  className={`whitespace-nowrap flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    mobileActiveColumn === col.status
                      ? 'bg-[var(--bg-active)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                      : 'text-[var(--text-muted)] bg-[var(--bg-elevated)] border border-[var(--border)]'
                  }`}
                >
                  <span className={`h-1.5 w-1.5 rounded-full ${col.dot}`} />
                  <span>{col.label}</span>
                  <span className="font-mono text-[9px] opacity-60">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="grid gap-2.5 md:grid-cols-2 xl:grid-cols-4 xl:flex-1 xl:min-h-0">
            {KANBAN_COLUMNS.map((col) => {
              const isVisibleOnMobile =
                mobileActiveColumn === 'ALL' || mobileActiveColumn === col.status;
              const colTasks = displayedTasks.filter((t) => t.status === col.status);
              const colGroups = groupTasksByProject(colTasks);

              return (
                <div
                  key={col.status}
                  className={`${isVisibleOnMobile ? 'flex' : 'hidden md:flex'} flex-col h-[65dvh] min-h-[300px] md:h-[420px] xl:h-full xl:min-h-0`}
                >
                  <div className="flex flex-1 min-h-0 flex-col rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5">
                    {/* Column Header */}
                    <div className="shrink-0 flex items-center justify-between pb-2 border-b border-[var(--border-muted)]">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                          {col.label}
                        </span>
                      </div>
                      <span className="rounded bg-[var(--bg-surface)] border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                        {colTasks.length}
                      </span>
                    </div>

                    {/* Project-Grouped Task Cards */}
                    <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pt-2 pr-1">
                      {colTasks.length === 0 ? (
                        <div className="rounded-md border border-dashed border-[var(--border)] py-8 text-center text-xs text-[var(--text-muted)]">
                          No tasks
                        </div>
                      ) : (
                        colGroups.map((group) => (
                          <div key={group.projectId} className="space-y-1.5">
                            {!projectId && colGroups.length > 1 && (
                              <div className="flex items-center justify-between gap-1.5 px-1 text-[10px] font-semibold uppercase tracking-wider text-brand-500">
                                <span className="inline-flex items-center gap-1 truncate">
                                  <FolderKanban className="h-3 w-3 shrink-0" />
                                  <span className="truncate">{group.projectName}</span>
                                </span>
                                <span className="font-mono text-[var(--text-muted)] shrink-0">
                                  {group.tasks.length}
                                </span>
                              </div>
                            )}

                            {group.tasks.map((task) => {
                              const priorityBorderColor =
                                task.priority === TaskPriority.URGENT ||
                                task.priority === TaskPriority.HIGH
                                  ? 'border-l-red-500'
                                  : task.priority === TaskPriority.MEDIUM
                                    ? 'border-l-amber-500'
                                    : 'border-l-brand-500';

                              const completedChecklist = task.checklist.filter((i) => i.completed).length;

                              return (
                                <div
                                  key={task.id}
                                  onClick={() => setSelectedTask(task)}
                                  className={`group relative cursor-pointer rounded-md border border-[var(--border)] bg-[var(--bg-surface)] p-3 shadow-card transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] border-l-2 ${priorityBorderColor}`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <Badge label={task.priority} />
                                    <span className="text-[9px] text-[var(--text-muted)] font-mono shrink-0">
                                      {task.taskDate}
                                    </span>
                                  </div>

                                  <div className="mt-2 inline-flex max-w-full items-center gap-1 rounded border border-[var(--brand-border)] bg-[var(--brand-muted)] px-1.5 py-0.5 text-[10px] font-medium text-brand-500">
                                    <FolderKanban className="h-2.5 w-2.5 shrink-0" />
                                    <span className="truncate">{group.projectName}</span>
                                  </div>

                                  <h4 className="mt-1.5 font-medium text-[var(--text-primary)] text-xs group-hover:text-brand-400 transition-colors leading-snug">
                                    {task.title}
                                  </h4>

                                  {task.description && (
                                    <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-muted)] leading-relaxed">
                                      {task.description}
                                    </p>
                                  )}

                                  {task.checklist.length > 0 && (
                                    <div className="mt-2 flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                                      <CheckCircle2 className="h-3 w-3 text-brand-400" />
                                      <span>
                                        {completedChecklist}/{task.checklist.length} checklist
                                      </span>
                                    </div>
                                  )}

                                  <div className="mt-2 flex items-center justify-between border-t border-[var(--border-muted)] pt-2 text-[10px]">
                                    <div className="flex items-center gap-1 text-[var(--text-muted)]">
                                      {task.estimatedMinutes != null && (
                                        <>
                                          <Clock className="h-2.5 w-2.5" />
                                          <span>{task.estimatedMinutes}m est</span>
                                        </>
                                      )}
                                    </div>
                                    <span className="text-brand-400 font-medium group-hover:underline">
                                      Move →
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {canAssignTask && (
        <CreateTaskModal open={createOpen} onClose={() => setCreateOpen(false)} />
      )}
      {canCreateStandup && (
        <StandupModal open={standupOpen} onClose={() => setStandupOpen(false)} />
      )}
      <TaskStatusModal task={selectedTask} onClose={() => setSelectedTask(null)} />
    </div>
  );
}
