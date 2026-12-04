'use client';

import { AppModule, Permission } from '@/contracts';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  FolderKanban,
  Plus,
  Search,
  UserCheck,
  Users,
  UsersRound,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { CreateProjectModal } from '../../../modules/projects/components/CreateProjectModal';
import { DailyMemberWorkBoard } from '../../../modules/work-planner/components/DailyMemberWorkBoard';
import { ProjectTeamFormationPanel } from '../../../modules/work-planner/components/ProjectTeamFormationPanel';
import { useProjects, useTeamMembers } from '../../../shared/api/queries';
import { ModuleGuard } from '../../../shared/components/layout/module-guard';
import { Avatar } from '../../../shared/components/ui/avatar';
import { Badge } from '../../../shared/components/ui/badge';
import { Button } from '../../../shared/components/ui/button';
import { GlassCard } from '../../../shared/components/ui/glass-card';
import { SearchableProjectSelect } from '../../../shared/components/ui/searchable-project-select';
import { useAuthStore } from '../../../shared/stores/auth.store';

function WorkPlannerContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const paramProjectId = searchParams.get('projectId') ?? '';
  const paramStep = searchParams.get('step');

  const [selectedProjectId, setSelectedProjectId] = useState(paramProjectId);
  const [step, setStep] = useState<'team' | 'work'>(
    paramStep === 'team' ? 'team' : 'work',
  );
  const [projectSearch, setProjectSearch] = useState('');
  const [createProjectOpen, setCreateProjectOpen] = useState(false);

  const { data: projectsData, isLoading: projectsLoading } = useProjects();
  const { data: teamData, isLoading: teamLoading } = useTeamMembers();

  const projects = useMemo(() => projectsData?.items ?? [], [projectsData?.items]);
  const allMembers = useMemo(() => teamData?.items ?? [], [teamData?.items]);

  const memberAvatarMap = useMemo(
    () => new Map(allMembers.map((m) => [m.id, m.avatarColor])),
    [allMembers],
  );

  // Sync URL query params cleanly (navigating to /work-planner resets to project picker)
  useEffect(() => {
    setSelectedProjectId(paramProjectId);
    if (paramStep === 'team' || paramStep === 'work') {
      setStep(paramStep);
    }
  }, [paramProjectId, paramStep]);

  const activeProject = useMemo(() => {
    if (!selectedProjectId) return null;
    return projects.find((p) => p.id === selectedProjectId) ?? null;
  }, [projects, selectedProjectId]);

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        (p.managerName ?? '').toLowerCase().includes(q),
    );
  }, [projects, projectSearch]);

  const handleSelectProject = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    const defaultStep: 'team' | 'work' =
      target && (target.members?.length ?? 0) === 0 ? 'team' : 'work';
    setSelectedProjectId(projectId);
    setStep(defaultStep);
    router.replace(`/work-planner?projectId=${projectId}&step=${defaultStep}`);
  };

  const handleBackToProjects = () => {
    setSelectedProjectId('');
    router.replace('/work-planner');
  };

  const handleStepChange = (nextStep: 'team' | 'work') => {
    setStep(nextStep);
    if (activeProject) {
      router.replace(`/work-planner?projectId=${activeProject.id}&step=${nextStep}`);
    }
  };

  const isLoading = projectsLoading || teamLoading;

  return (
    <ModuleGuard module={AppModule.WORK_PLANNER}>
      <div className="space-y-4">
        {/* Stage 1: Project Selector View */}
        {!activeProject ? (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
                  Squad &amp; Daily Work
                </h1>
                <p className="mt-0.5 text-sm text-[var(--text-muted)]">
                  Select a project first to view its team members and manage daily work
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {projects.length > 0 && (
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      value={projectSearch}
                      onChange={(e) => setProjectSearch(e.target.value)}
                      placeholder="Search projects..."
                      className="h-8 w-48 sm:w-56 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
                    />
                  </div>
                )}

                {hasPermission(Permission.project_write) && (
                  <Button size="sm" variant="primary" onClick={() => setCreateProjectOpen(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>New Project</span>
                  </Button>
                )}
              </div>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-14 text-xs text-[var(--text-muted)]">
                <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
                Loading projects...
              </div>
            ) : projects.length === 0 ? (
              <GlassCard className="py-12 text-center space-y-2.5">
                <FolderKanban className="mx-auto h-9 w-9 text-[var(--text-muted)]" />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  No Projects Yet
                </h3>
                <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
                  Create your first project to organize a squad and assign daily tasks.
                </p>
                {hasPermission(Permission.project_write) && (
                  <div>
                    <Button size="sm" onClick={() => setCreateProjectOpen(true)}>
                      <Plus className="h-3.5 w-3.5" />
                      <span>Create Project</span>
                    </Button>
                  </div>
                )}
              </GlassCard>
            ) : filteredProjects.length === 0 ? (
              <GlassCard className="py-10 text-center text-xs text-[var(--text-muted)]">
                No projects match &ldquo;{projectSearch}&rdquo;.
              </GlassCard>
            ) : (
              <div className="grid gap-3.5 md:grid-cols-2 xl:grid-cols-3">
                {filteredProjects.map((project) => {
                  const squad = project.members ?? [];
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => handleSelectProject(project.id)}
                      className="group flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4 text-left shadow-card transition hover:border-brand-500/50 hover:shadow-md"
                    >
                      <div className="w-full space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded border border-[var(--brand-border)] bg-[var(--brand-muted)] px-2 py-0.5 font-mono text-[11px] font-semibold text-brand-500">
                            {project.code}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Badge label={project.status} showDot />
                            <Badge label={project.priority} />
                          </div>
                        </div>

                        <div>
                          <h2 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-brand-500 transition-colors leading-snug">
                            {project.name}
                          </h2>
                          {project.description && (
                            <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
                              {project.description}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                          <UserCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                          <span className="truncate">
                            Manager:{' '}
                            <strong className="font-medium text-[var(--text-primary)]">
                              {project.managerName ?? 'Unassigned'}
                            </strong>
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 flex w-full items-center justify-between border-t border-[var(--border-muted)] pt-3">
                        <div className="flex items-center gap-2">
                          {squad.length > 0 ? (
                            <div className="flex -space-x-1.5">
                              {squad.slice(0, 4).map((m) => (
                                <div
                                  key={m.memberId}
                                  className="ring-2 ring-[var(--bg-surface)] rounded-full"
                                >
                                  <Avatar
                                    name={m.fullName ?? m.email ?? 'Member'}
                                    color={memberAvatarMap.get(m.memberId) ?? '#5b6cf6'}
                                    size="sm"
                                  />
                                </div>
                              ))}
                            </div>
                          ) : (
                            <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          )}
                          <span className="text-xs text-[var(--text-muted)]">
                            {squad.length} {squad.length === 1 ? 'member' : 'members'}
                          </span>
                        </div>

                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-500 group-hover:translate-x-0.5 transition-transform">
                          <span>Open Planner</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : (
          /* Stage 2: Selected Project Workspace */
          <>
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3 shadow-card">
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={handleBackToProjects}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:border-brand-500/40 hover:text-[var(--text-primary)] transition"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Projects</span>
                </button>

                <div className="h-5 w-px bg-[var(--border)] hidden sm:block" />

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-[var(--brand-border)] bg-[var(--brand-muted)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-brand-500">
                      {activeProject.code}
                    </span>
                    <h1 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate">
                      {activeProject.name}
                    </h1>
                    <Badge label={activeProject.status} showDot />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SearchableProjectSelect
                  value={activeProject.id}
                  onChange={handleSelectProject}
                  options={projects.map((p) => ({
                    id: p.id,
                    name: p.name,
                    code: p.code,
                    count: p.members?.length ?? 0,
                  }))}
                  ariaLabel="Switch project"
                  className="w-56"
                />

                <div className="flex items-center rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5">
                  <button
                    type="button"
                    onClick={() => handleStepChange('work')}
                    className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
                      step === 'work'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <CalendarCheck className="h-3.5 w-3.5" />
                    <span>Daily Work</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepChange('team')}
                    className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
                      step === 'team'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <UsersRound className="h-3.5 w-3.5" />
                    <span>Manage Team</span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      ({activeProject.members?.length ?? 0})
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {step === 'team' ? (
              <ProjectTeamFormationPanel
                project={activeProject}
                allMembers={allMembers}
                onProceedToWork={() => handleStepChange('work')}
              />
            ) : (
              <DailyMemberWorkBoard
                project={activeProject}
                allMembers={allMembers}
                onBackToTeam={() => handleStepChange('team')}
              />
            )}
          </>
        )}

        <CreateProjectModal open={createProjectOpen} onClose={() => setCreateProjectOpen(false)} />
      </div>
    </ModuleGuard>
  );
}

export default function WorkPlannerPage() {
  return (
    <Suspense fallback={null}>
      <WorkPlannerContent />
    </Suspense>
  );
}
