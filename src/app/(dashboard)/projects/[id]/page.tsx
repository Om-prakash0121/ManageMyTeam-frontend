'use client';

import { Permission, ProjectRole, SystemRole, type TaskDto } from '@/contracts';
import {
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  GitBranch,
  Pencil,
  Plus,
  Trash2,
  Users,
  UsersRound,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { CreateTaskModal } from '../../../../modules/tasks/components/CreateTaskModal';
import { TaskStatusModal } from '../../../../modules/tasks/components/TaskStatusModal';
import { EditProjectModal } from '../../../../modules/projects/components/EditProjectModal';
import { ProjectDocumentsPanel } from '../../../../modules/projects/components/ProjectDocumentsPanel';
import { ProjectManagerAssignmentCard } from '../../../../modules/work-planner/components/ProjectManagerAssignmentCard';
import { ProjectTeamFormationPanel } from '../../../../modules/work-planner/components/ProjectTeamFormationPanel';
import {
  useDailySnapshots,
  useDeleteProject,
  useProject,
  useTasks,
  useTeamMembers,
} from '../../../../shared/api/queries';
import { Badge } from '../../../../shared/components/ui/badge';
import { Button } from '../../../../shared/components/ui/button';
import { GlassCard } from '../../../../shared/components/ui/glass-card';
import { Modal } from '../../../../shared/components/ui/modal';
import { useAuthStore } from '../../../../shared/stores/auth.store';

const AnalyticsLandscape3D = dynamic(
  () => import('../../../../modules/galaxy-3d/AnalyticsLandscape3D'),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[240px] items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] text-sm text-[var(--text-muted)]">
        Loading velocity chart...
      </div>
    ),
  },
);

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const projectId = params.id;
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const { data: project, isLoading, isError } = useProject(projectId);
  const { data: teamData } = useTeamMembers();
  const { data: tasksData } = useTasks({ projectId });
  const { data: snapshots } = useDailySnapshots(projectId);
  const deleteProject = useDeleteProject();

  const [tab, setTab] = useState<'overview' | 'members' | 'tasks' | 'documents' | 'analytics'>(
    'overview',
  );
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [activeTask, setActiveTask] = useState<TaskDto | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-[var(--text-muted)]">
        <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
        Loading project workspace...
      </div>
    );
  }

  if (isError || !project) {
    return (
      <GlassCard className="py-12 text-center">
        <h3 className="text-sm font-semibold text-red-400">Project unavailable</h3>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          You are not involved in this project or it could not be located.
        </p>
        <div className="mt-4">
          <Link href="/projects">
            <Button size="sm" variant="secondary">
              ← Return to Projects
            </Button>
          </Link>
        </div>
      </GlassCard>
    );
  }

  const currentMembers = project.members ?? [];
  const documents = project.documents ?? [];
  const tasks = tasksData?.items ?? [];
  const completedTasks = tasks.filter((t) => t.status === 'DONE').length;
  const completionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

  const isDeveloper = user?.systemRole === SystemRole.DEVELOPER;
  const isProjectTechLead = currentMembers.some(
    (m) =>
      (m.memberId === profile?.id || (user?.email && m.email === user.email)) &&
      m.projectRole === ProjectRole.TECH_LEAD,
  );
  const canAssignTask =
    !isDeveloper && (hasPermission(Permission.task_assign) || isProjectTechLead);
  const canManageTeam =
    !isDeveloper &&
    (hasPermission(Permission.project_manage) || hasPermission(Permission.project_write));
  const canEditOrDeleteProject =
    user?.systemRole === SystemRole.SUPER_ADMIN || user?.systemRole === SystemRole.MANAGER;

  const handleConfirmDelete = async () => {
    try {
      await deleteProject.mutateAsync(project.id);
      toast.success(`Deleted project "${project.name}"`);
      router.push('/projects');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to delete project');
    }
  };

  return (
    <div className="space-y-3">
      {/* Top Breadcrumb & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-3">
          <Link
            href="/projects"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
            title="Back to Projects"
            aria-label="Back to Projects"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded bg-[var(--brand-muted)] border border-[var(--brand-border)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-brand-400">
                {project.code}
              </span>
              <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
                {project.name}
              </h1>
              <Badge label={project.status} showDot />
              <Badge label={project.priority} />
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-muted)] flex items-center gap-1.5 font-mono">
              <Calendar className="h-3 w-3" />
              <span>{project.startDate ?? 'No start'} → {project.targetDate ?? 'No target'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
          {canEditOrDeleteProject && (
            <>
              <Button size="sm" variant="secondary" onClick={() => setEditOpen(true)}>
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </Button>
              <Button size="sm" variant="danger" onClick={() => setDeleteConfirmOpen(true)}>
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </Button>
            </>
          )}
          {canManageTeam && (
            <Button size="sm" variant="secondary" onClick={() => setTab('members')}>
              <Users className="h-3.5 w-3.5" />
              <span>{currentMembers.length === 0 ? 'Create Team' : 'Manage Team'}</span>
            </Button>
          )}
          {canAssignTask && (
            <>
              <Link href={`/work-planner?projectId=${project.id}&step=work`}>
                <Button size="sm" variant="secondary">
                  <UsersRound className="h-3.5 w-3.5" />
                  <span>Daily Work</span>
                </Button>
              </Link>
              <Button size="sm" onClick={() => setTaskModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                <span>Assign Task</span>
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Horizontal Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-[var(--border)]">
        {(['overview', 'members', 'tasks', 'documents', 'analytics'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`relative whitespace-nowrap px-3.5 py-2 text-xs font-medium capitalize transition ${
              tab === t
                ? 'text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            }`}
          >
            {t}
            {t === 'members' && ` (${currentMembers.length})`}
            {t === 'tasks' && ` (${tasks.length})`}
            {t === 'documents' && ` (${documents.length})`}
            {tab === t && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-500 rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* Tab 1: Overview */}
      {tab === 'overview' && (
        <div className="grid gap-3 md:grid-cols-3">
          <GlassCard className="md:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Project Scope & Deliverables
            </h3>
            <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-secondary)]">
              {project.description || 'No description provided for this project.'}
            </p>

            <div className="mt-5 border-t border-[var(--border-muted)] pt-4">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-[var(--text-muted)] font-medium">Completion Progress</span>
                <span className="font-mono font-semibold text-emerald-400">{completionRate}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all"
                  style={{ width: `${completionRate}%` }}
                />
              </div>
            </div>

            {!project.managerMemberId ? (
              <div className="mt-5">
                <ProjectManagerAssignmentCard
                  project={project}
                  allMembers={teamData?.items ?? []}
                />
              </div>
            ) : currentMembers.length === 0 && canManageTeam ? (
              <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-muted)] p-3.5">
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    No project team formed yet
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    Select engineers, set project roles & daily capacity, and form the squad under this project.
                  </p>
                </div>
                <Button size="sm" onClick={() => setTab('members')} className="shrink-0">
                  <Users className="h-3.5 w-3.5" />
                  <span>Create Team</span>
                </Button>
              </div>
            ) : null}
          </GlassCard>

          <GlassCard>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Delivery Metrics
            </h3>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border)] gap-2">
                <span className="text-[var(--text-secondary)]">Project Manager</span>
                <span
                  className={`font-semibold truncate ${
                    project.managerMemberId
                      ? 'text-[var(--text-primary)]'
                      : 'text-amber-400'
                  }`}
                >
                  {project.managerMemberId
                    ? project.managerName ?? 'Assigned'
                    : 'Not Assigned'}
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border)]">
                <span className="text-[var(--text-secondary)]">Assigned Team</span>
                <span className="font-semibold text-[var(--text-primary)] font-mono">{currentMembers.length} members</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border)]">
                <span className="text-[var(--text-secondary)]">Total Tasks</span>
                <span className="font-semibold text-[var(--text-primary)] font-mono">{tasks.length}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border)]">
                <span className="text-[var(--text-secondary)]">Completed Tasks</span>
                <span className="font-semibold text-emerald-400 font-mono">{completedTasks}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border)]">
                <span className="text-[var(--text-secondary)]">Target Date</span>
                <span className="font-semibold font-mono text-[var(--text-primary)]">{project.targetDate ?? 'None'}</span>
              </div>
            </div>
          </GlassCard>

          {/* Project Repositories */}
          {(project.repoLinks ?? []).length > 0 && (
            <GlassCard className="md:col-span-2">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-brand-400" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Project Repositories
                  </h3>
                </div>
                <span className="text-xs text-[var(--text-muted)] font-mono">
                  {project.repoLinks?.length} configured
                </span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {project.repoLinks?.map((repo) => (
                  <div
                    key={repo.id}
                    className="flex items-center justify-between gap-2 p-3 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)] transition"
                  >
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-400 block">
                        {repo.label}
                      </span>
                      <span className="text-xs text-[var(--text-primary)] font-mono truncate block mt-0.5">
                        {repo.url}
                      </span>
                    </div>
                    <a
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition shrink-0"
                      title="Open repository in new tab"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {/* Project Study Documents */}
          <div className="md:col-span-3">
            <ProjectDocumentsPanel
              projectId={project.id}
              documents={documents}
              canManage={canManageTeam}
              maxVisible={2}
              onSeeAll={() => setTab('documents')}
            />
          </div>
        </div>
      )}

      {/* Tab 2: Team Members (Bulk Squad Formation & Roster) */}
      {tab === 'members' && (
        <ProjectTeamFormationPanel
          project={project}
          allMembers={teamData?.items ?? []}
          onProceedToWork={() => router.push(`/work-planner?projectId=${project.id}&step=work`)}
        />
      )}

      {/* Tab 3: Tasks */}
      {tab === 'tasks' && (
        <div className="space-y-3">
          {tasks.length === 0 ? (
            <GlassCard className="py-10 text-center text-sm text-[var(--text-muted)]">
              No tasks assigned for this project yet.
            </GlassCard>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tasks.map((t) => (
                <GlassCard
                  key={t.id}
                  hoverEffect
                  onClick={() => setActiveTask(t)}
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Badge label={t.status} showDot />
                    <Badge label={t.priority} />
                  </div>
                  <h4 className="font-semibold text-[var(--text-primary)] text-sm">{t.title}</h4>
                  <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pt-2 border-t border-[var(--border-muted)]">
                    <div className="flex items-center gap-1 font-mono">
                      <Clock className="h-3 w-3" />
                      <span>{t.estimatedMinutes}m est</span>
                    </div>
                    <span className="font-mono">{t.taskDate}</span>
                  </div>
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: Study Documents (View-Only) */}
      {tab === 'documents' && (
        <ProjectDocumentsPanel
          projectId={project.id}
          documents={documents}
          canManage={canManageTeam}
        />
      )}

      {/* Tab 5: Analytics */}
      {tab === 'analytics' && (
        <div className="space-y-3">
          <AnalyticsLandscape3D snapshots={snapshots ?? []} />
        </div>
      )}

      <CreateTaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        defaultProjectId={projectId}
      />
      <TaskStatusModal task={activeTask} onClose={() => setActiveTask(null)} />
      <EditProjectModal project={editOpen ? project : null} onClose={() => setEditOpen(false)} />
      <Modal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete Project"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">
            Are you sure you want to delete{' '}
            <strong className="text-[var(--text-primary)]">{project.name}</strong>? This permanently
            removes its squad memberships, tasks, and uploaded study documents.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleteProject.isPending}
              onClick={() => void handleConfirmDelete()}
            >
              Delete Project
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
