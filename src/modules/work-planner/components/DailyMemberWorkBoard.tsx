'use client';

import {
  Permission,
  ProjectRole,
  SystemRole,
  TaskPriority,
  TaskStatus,
  type ProjectDto,
  type TaskDto,
  type TeamMemberDto,
} from '@/contracts';
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Plus,
  Search,
  Send,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useBatchCreateTasks, useTasks } from '../../../shared/api/queries';
import { Avatar } from '../../../shared/components/ui/avatar';
import { Badge } from '../../../shared/components/ui/badge';
import { Button } from '../../../shared/components/ui/button';
import { GlassCard } from '../../../shared/components/ui/glass-card';
import { useAuthStore } from '../../../shared/stores/auth.store';
import { TaskStatusModal } from '../../tasks/components/TaskStatusModal';

interface DailyMemberWorkBoardProps {
  project: ProjectDto;
  allMembers: TeamMemberDto[];
  onBackToTeam: () => void;
}

interface QuickDraft {
  title: string;
  description: string;
  priority: TaskPriority;
}

function formatRoleLabel(role?: string | null): string {
  if (!role) return 'Member';
  return role
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function shiftDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function DailyMemberWorkBoard({
  project,
  allMembers,
  onBackToTeam,
}: DailyMemberWorkBoardProps) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const [taskDate, setTaskDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [memberSearch, setMemberSearch] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [showAddForm, setShowAddForm] = useState(false);
  const [draft, setDraft] = useState<QuickDraft>({
    title: '',
    description: '',
    priority: TaskPriority.MEDIUM,
  });
  const [selectedTask, setSelectedTask] = useState<TaskDto | null>(null);

  // Reset selected member when switching project
  useEffect(() => {
    setSelectedMemberId(null);
    setShowAddForm(false);
    setStatusFilter('ALL');
  }, [project.id]);

  // Fetch tasks strictly for the selected project + selected date (daily datewise)
  const { data: tasksData, isLoading: tasksLoading } = useTasks({
    projectId: project.id,
    taskDate,
  });
  const batchCreateTasks = useBatchCreateTasks();

  const teamMemberMap = useMemo(
    () => new Map(allMembers.map((m) => [m.id, m])),
    [allMembers],
  );

  const squadMembers = useMemo(
    () =>
      (project.members ?? []).filter((m) => {
        const staff = teamMemberMap.get(m.memberId);
        return (
          m.companyRole?.toUpperCase() !== SystemRole.SUPER_ADMIN &&
          staff?.systemRole?.toUpperCase() !== SystemRole.SUPER_ADMIN &&
          staff?.companyRole?.toUpperCase() !== SystemRole.SUPER_ADMIN
        );
      }),
    [project.members, teamMemberMap],
  );

  const visibleMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return squadMembers;
    return squadMembers.filter(
      (m) =>
        (m.fullName ?? '').toLowerCase().includes(q) ||
        (m.email ?? '').toLowerCase().includes(q) ||
        formatRoleLabel(m.companyRole || m.projectRole).toLowerCase().includes(q),
    );
  }, [squadMembers, memberSearch]);

  const isDeveloper = user?.systemRole === SystemRole.DEVELOPER;
  const canManageTeam =
    !isDeveloper &&
    (hasPermission(Permission.project_manage) || hasPermission(Permission.project_write));
  const isProjectTechLead = squadMembers.some(
    (m) =>
      (m.memberId === profile?.id || (user?.email && m.email === user.email)) &&
      m.projectRole === ProjectRole.TECH_LEAD,
  );
  const canAssignWork =
    !isDeveloper && (hasPermission(Permission.task_assign) || isProjectTechLead);

  const dayTasks = useMemo(() => tasksData?.items ?? [], [tasksData?.items]);

  const tasksByMember = useMemo(() => {
    const map = new Map<string, TaskDto[]>();
    for (const t of dayTasks) {
      const list = map.get(t.assigneeMemberId) ?? [];
      list.push(t);
      map.set(t.assigneeMemberId, list);
    }
    return map;
  }, [dayTasks]);

  const selectedMember = useMemo(
    () => squadMembers.find((m) => m.memberId === selectedMemberId) ?? null,
    [squadMembers, selectedMemberId],
  );

  const selectedMemberTasks = useMemo(() => {
    if (!selectedMember) return [];
    const list = tasksByMember.get(selectedMember.memberId) ?? [];
    if (statusFilter === 'ALL') return list;
    return list.filter((t) => t.status === statusFilter);
  }, [selectedMember, tasksByMember, statusFilter]);

  const selectedMemberStats = useMemo(() => {
    if (!selectedMember) return { total: 0, active: 0, done: 0 };
    const list = tasksByMember.get(selectedMember.memberId) ?? [];
    const done = list.filter((t) => t.status === TaskStatus.DONE).length;
    return {
      total: list.length,
      active: list.length - done,
      done,
    };
  }, [selectedMember, tasksByMember]);

  const handleSelectMember = (memberId: string) => {
    setSelectedMemberId(memberId);
    setShowAddForm(false);
    setStatusFilter('ALL');
  };

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMember) return;
    if (draft.title.trim().length < 2) {
      toast.error('Enter a task title (at least 2 characters)');
      return;
    }

    try {
      await batchCreateTasks.mutateAsync({
        projectId: project.id,
        taskDate,
        tasks: [
          {
            assigneeMemberId: selectedMember.memberId,
            title: draft.title.trim(),
            description: draft.description.trim() || null,
            priority: draft.priority,
            dueDate: taskDate,
            estimatedMinutes: null,
            checklist: [],
          },
        ],
      });
      toast.success(`Task assigned to ${selectedMember.fullName ?? 'member'} for ${taskDate}`);
      setDraft({
        title: '',
        description: '',
        priority: TaskPriority.MEDIUM,
      });
      setShowAddForm(false);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to assign task');
    }
  };

  if (squadMembers.length === 0) {
    return (
      <GlassCard className="py-14 text-center space-y-3">
        <Users className="mx-auto h-9 w-9 text-[var(--text-muted)]" />
        <h3 className="text-sm font-semibold text-[var(--text-primary)]">
          No Team Members in {project.name}
        </h3>
        <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
          Add members to this project first to view and assign their daily work.
        </p>
        <div>
          <Button size="sm" variant="primary" onClick={onBackToTeam}>
            <UserPlus className="h-3.5 w-3.5" />
            <span>Add Team Members</span>
          </Button>
        </div>
      </GlassCard>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Daily Date Selector Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-card">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5">
            <button
              type="button"
              onClick={() => setTaskDate((d) => shiftDate(d, -1))}
              className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] transition"
              title="Previous day"
              aria-label="Previous day"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <div className="flex items-center gap-1.5 px-2 text-xs">
              <Calendar className="h-3.5 w-3.5 text-brand-500" />
              <input
                type="date"
                value={taskDate}
                onChange={(e) => setTaskDate(e.target.value)}
                className="bg-transparent font-mono text-[var(--text-primary)] outline-none"
                aria-label="Select work date"
              />
            </div>
            <button
              type="button"
              onClick={() => setTaskDate((d) => shiftDate(d, 1))}
              className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] transition"
              title="Next day"
              aria-label="Next day"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setTaskDate(new Date().toISOString().slice(0, 10))}
            className="h-7 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
          >
            Today
          </button>
        </div>

        <span className="text-xs text-[var(--text-muted)]">
          Showing tasks for <strong className="font-mono text-[var(--text-primary)]">{taskDate}</strong>{' '}
          ({dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'})
        </span>
      </div>

      {/* Master-Detail Split: Team List + Selected Member Daily Tasks */}
      <div className="grid gap-4 lg:grid-cols-12 items-start">
        {/* Left Pane: Team Members List View */}
        <div className="lg:col-span-4 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-card overflow-hidden">
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Team Members ({squadMembers.length})
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Click a member to view tasks for {taskDate}
              </p>
            </div>
            {canManageTeam && (
              <button
                type="button"
                onClick={onBackToTeam}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition"
              >
                <UserPlus className="h-3 w-3" />
                <span>Edit</span>
              </button>
            )}
          </div>

          <div className="border-b border-[var(--border-muted)] bg-[var(--bg-elevated)]/40 px-3 py-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search team members..."
                className="h-8 w-full rounded-md border border-[var(--border)] bg-[var(--bg-surface)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div className="divide-y divide-[var(--border-muted)] max-h-[500px] overflow-y-auto">
            {visibleMembers.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--text-muted)]">
                No team members match &ldquo;{memberSearch}&rdquo;.
              </div>
            ) : (
              visibleMembers.map((m) => {
                const staff = teamMemberMap.get(m.memberId);
                const memberTasks = tasksByMember.get(m.memberId) ?? [];
                const isSelected = selectedMemberId === m.memberId;
                const roleLabel = formatRoleLabel(m.companyRole || m.projectRole);

                return (
                  <button
                    key={m.memberId}
                    type="button"
                    onClick={() => handleSelectMember(m.memberId)}
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition ${
                      isSelected
                        ? 'bg-brand-500/[0.08] border-l-2 border-l-brand-500'
                        : 'hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        name={m.fullName ?? m.email ?? 'Member'}
                        color={staff?.avatarColor ?? '#5b6cf6'}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium truncate ${
                            isSelected ? 'text-brand-500 font-semibold' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {m.fullName ?? m.email ?? m.memberId}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate">
                          {roleLabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-medium ${
                          memberTasks.length > 0
                            ? 'bg-[var(--bg-elevated)] border border-[var(--border)] text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {tasksLoading ? '…' : memberTasks.length}
                      </span>
                      <ChevronRight
                        className={`h-4 w-4 transition ${
                          isSelected ? 'text-brand-500' : 'text-[var(--text-muted)]'
                        }`}
                      />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Pane: Assigned Tasks for Selected Member on Selected Date */}
        <div className="lg:col-span-8 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-card overflow-hidden min-h-[420px] flex flex-col">
          {!selectedMember ? (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-brand-500">
                <ClipboardList className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Select a Team Member
              </h3>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-[var(--text-muted)]">
                Choose any member from the list on the left to view their tasks for{' '}
                <strong className="font-mono text-[var(--text-primary)]">{taskDate}</strong>.
              </p>
            </div>
          ) : (
            <>
              {/* Selected Member Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg-elevated)]/45 px-5 py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    name={selectedMember.fullName ?? selectedMember.email ?? 'Member'}
                    color={teamMemberMap.get(selectedMember.memberId)?.avatarColor ?? '#5b6cf6'}
                    size="md"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {selectedMember.fullName ?? selectedMember.email ?? selectedMember.memberId}
                      </h3>
                      <span className="rounded border border-[var(--border)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                        {formatRoleLabel(selectedMember.companyRole || selectedMember.projectRole)}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2.5 text-xs text-[var(--text-muted)]">
                      <span className="font-mono text-[var(--text-secondary)]">{taskDate}</span>
                      <span>·</span>
                      <span>
                        <strong className="font-mono text-[var(--text-primary)]">
                          {selectedMemberStats.total}
                        </strong>{' '}
                        {selectedMemberStats.total === 1 ? 'task' : 'tasks'}
                      </span>
                      <span>·</span>
                      <span>
                        <strong className="font-mono text-amber-500">
                          {selectedMemberStats.active}
                        </strong>{' '}
                        active
                      </span>
                      <span>·</span>
                      <span>
                        <strong className="font-mono text-emerald-500">
                          {selectedMemberStats.done}
                        </strong>{' '}
                        completed
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-8 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] outline-none focus:border-brand-500"
                    aria-label="Filter by task status"
                  >
                    <option value="ALL">All Statuses</option>
                    {Object.values(TaskStatus).map((st) => (
                      <option key={st} value={st}>
                        {st.replaceAll('_', ' ')}
                      </option>
                    ))}
                  </select>

                  {canAssignWork && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => setShowAddForm((prev) => !prev)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Task</span>
                    </Button>
                  )}
                </div>
              </div>

              {/* Quick Add Task Form (creates task for selected taskDate) */}
              {canAssignWork && showAddForm && (
                <form
                  onSubmit={(e) => void handleAssignTask(e)}
                  className="border-b border-[var(--border)] bg-[var(--bg-elevated)]/65 px-5 py-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Assign Task to {selectedMember.fullName?.split(' ')[0] ?? 'Member'} for{' '}
                      <span className="font-mono text-brand-500">{taskDate}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      aria-label="Close form"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                    <div className="sm:col-span-8 space-y-1">
                      <label className="block text-[11px] font-medium text-[var(--text-secondary)]">
                        Task Title *
                      </label>
                      <input
                        type="text"
                        autoFocus
                        required
                        placeholder="Enter task title..."
                        value={draft.title}
                        onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                        className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
                      />
                    </div>

                    <div className="sm:col-span-4 space-y-1">
                      <label className="block text-[11px] font-medium text-[var(--text-secondary)]">
                        Priority
                      </label>
                      <select
                        value={draft.priority}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            priority: e.target.value as TaskPriority,
                          }))
                        }
                        className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] outline-none focus:border-brand-500"
                      >
                        {Object.values(TaskPriority).map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[var(--text-secondary)]">
                      Notes (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="Add optional notes or acceptance criteria..."
                      value={draft.description}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, description: e.target.value }))
                      }
                      className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => setShowAddForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      variant="primary"
                      loading={batchCreateTasks.isPending}
                    >
                      <Send className="h-3 w-3" />
                      <span>Assign Task</span>
                    </Button>
                  </div>
                </form>
              )}

              {/* Assigned Tasks for Selected Date */}
              <div className="flex-1 overflow-y-auto p-4 max-h-[460px]">
                {tasksLoading ? (
                  <div className="flex items-center justify-center py-12 text-xs text-[var(--text-muted)]">
                    <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
                    Loading tasks for {taskDate}...
                  </div>
                ) : selectedMemberTasks.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg-elevated)]/30 py-12 text-center">
                    <ClipboardList className="h-7 w-7 text-[var(--text-muted)] opacity-60 mb-2" />
                    <p className="text-xs font-medium text-[var(--text-primary)]">
                      No tasks for {taskDate}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {statusFilter === 'ALL'
                        ? `${selectedMember.fullName ?? 'This member'} has no tasks scheduled on ${taskDate}.`
                        : `No tasks with status ${statusFilter.replaceAll('_', ' ')} on ${taskDate}.`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {selectedMemberTasks.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => setSelectedTask(task)}
                        className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/40 p-3.5 text-left hover:border-brand-500/45 hover:bg-[var(--bg-elevated)] transition"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge label={task.status} showDot />
                            <Badge label={task.priority} />
                          </div>
                          <div className="text-sm font-medium text-[var(--text-primary)]">
                            {task.title}
                          </div>
                          {task.description && (
                            <p className="line-clamp-1 text-xs text-[var(--text-muted)]">
                              {task.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3 shrink-0 text-xs">
                          {task.estimatedMinutes !== null && task.estimatedMinutes !== undefined && (
                            <span className="inline-flex items-center gap-1 font-mono text-[var(--text-muted)]">
                              <Clock className="h-3.5 w-3.5" />
                              {task.estimatedMinutes}m
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 font-medium text-brand-500">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Update
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <TaskStatusModal task={selectedTask} onClose={() => setSelectedTask(null)} />
    </div>
  );
}
