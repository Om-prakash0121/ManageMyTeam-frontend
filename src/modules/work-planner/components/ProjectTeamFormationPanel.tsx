'use client';

import {
  Permission,
  ProjectRole,
  SystemRole,
  type ProjectDto,
  type TeamMemberDto,
} from '@/contracts';
import {
  ArrowRight,
  Check,
  GitBranch,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  useBatchAssignProjectMembers,
  useRemoveProjectMember,
  useUpdateProjectMember,
} from '../../../shared/api/queries';
import { Avatar } from '../../../shared/components/ui/avatar';
import { Badge } from '../../../shared/components/ui/badge';
import { Button } from '../../../shared/components/ui/button';
import { GlassCard } from '../../../shared/components/ui/glass-card';
import { useAuthStore } from '../../../shared/stores/auth.store';
import { ProjectManagerAssignmentCard } from './ProjectManagerAssignmentCard';

interface StagedAssignment {
  member: TeamMemberDto;
  projectRole: ProjectRole;
  allocatedHours: number;
}

interface ProjectTeamFormationPanelProps {
  project: ProjectDto;
  allMembers: TeamMemberDto[];
  onProceedToWork: () => void;
}

function suggestProjectRole(companyRole: string): ProjectRole {
  const upper = companyRole.toUpperCase();
  if (upper.includes('TECH_LEAD')) return ProjectRole.TECH_LEAD;
  if (upper.includes('QA')) return ProjectRole.QA;
  if (upper.includes('DESIGN')) return ProjectRole.DESIGNER;
  if (upper.includes('DEVOPS')) return ProjectRole.DEVOPS;
  return ProjectRole.DEVELOPER;
}

export function ProjectTeamFormationPanel({
  project,
  allMembers,
  onProceedToWork,
}: ProjectTeamFormationPanelProps) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const hasPermission = useAuthStore((s) => s.hasPermission);

  const isDeveloper = user?.systemRole === SystemRole.DEVELOPER;
  const hasTeamManagePermission =
    !isDeveloper &&
    (hasPermission(Permission.project_manage) || hasPermission(Permission.project_write));
  const canManageTeam = hasTeamManagePermission && Boolean(project.managerMemberId);

  const isProjectTechLead = (project.members ?? []).some(
    (m) =>
      (m.memberId === profile?.id || (user?.email && m.email === user.email)) &&
      m.projectRole === ProjectRole.TECH_LEAD,
  );
  const canAssignDailyWork =
    !isDeveloper && (hasPermission(Permission.task_assign) || isProjectTechLead);

  const batchAssign = useBatchAssignProjectMembers();
  const updateMember = useUpdateProjectMember();
  const removeMember = useRemoveProjectMember();

  const [search, setSearch] = useState('');
  const [staged, setStaged] = useState<Record<string, StagedAssignment>>({});
  const [selectedRepoIds, setSelectedRepoIds] = useState<string[]>([]);

  useEffect(() => {
    setStaged({});
    setSelectedRepoIds((project.repoLinks ?? []).map((r) => r.id));
  }, [project.id, project.repoLinks]);

  const currentMembers = project.members ?? [];
  const currentMemberIds = useMemo(
    () => new Set(currentMembers.map((m) => m.memberId)),
    [currentMembers],
  );

  const memberAvatarMap = useMemo(
    () => new Map(allMembers.map((m) => [m.id, m.avatarColor])),
    [allMembers],
  );

  const availableMembers = useMemo(() => {
    const base = allMembers.filter(
      (m) =>
        !currentMemberIds.has(m.id) &&
        m.id !== project.managerMemberId &&
        m.systemRole?.toUpperCase() !== SystemRole.SUPER_ADMIN &&
        m.companyRole?.toUpperCase() !== SystemRole.SUPER_ADMIN,
    );
    if (!search.trim()) return base;
    const q = search.toLowerCase();
    return base.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.companyRole.toLowerCase().includes(q) ||
        m.department?.toLowerCase().includes(q),
    );
  }, [allMembers, currentMemberIds, project.managerMemberId, search]);

  const stagedList = useMemo(() => Object.values(staged), [staged]);

  const toggleSelectMember = (member: TeamMemberDto) => {
    setStaged((prev) => {
      if (prev[member.id]) {
        const next = { ...prev };
        delete next[member.id];
        return next;
      }
      return {
        ...prev,
        [member.id]: {
          member,
          projectRole: suggestProjectRole(member.companyRole),
          allocatedHours: Math.min(24, Math.max(1, member.dailyCapacityHours || 8)),
        },
      };
    });
  };

  const updateStagedField = (
    memberId: string,
    patch: Partial<Pick<StagedAssignment, 'projectRole' | 'allocatedHours'>>,
  ) => {
    setStaged((prev) => {
      const current = prev[memberId];
      if (!current) return prev;
      return {
        ...prev,
        [memberId]: { ...current, ...patch },
      };
    });
  };

  const handleSelectAllVisible = () => {
    setStaged((prev) => {
      const next = { ...prev };
      for (const m of availableMembers) {
        if (!next[m.id]) {
          next[m.id] = {
            member: m,
            projectRole: suggestProjectRole(m.companyRole),
            allocatedHours: Math.min(24, Math.max(1, m.dailyCapacityHours || 8)),
          };
        }
      }
      return next;
    });
  };

  const handleCommitSquad = async () => {
    if (stagedList.length === 0) return;

    const projectRepos = project.repoLinks ?? [];
    const selectedRepos = projectRepos.filter((r) => selectedRepoIds.includes(r.id));

    try {
      const result = await batchAssign.mutateAsync({
        projectId: project.id,
        data: {
          members: stagedList.map((item) => ({
            memberId: item.member.id,
            projectRole: item.projectRole,
            allocatedHours: item.allocatedHours,
            selectedRepoLinks: selectedRepos.length > 0 ? selectedRepos : undefined,
          })),
        },
      });
      toast.success(
        `Added ${result.added.length} member${result.added.length === 1 ? '' : 's'} to ${project.name}`,
      );
      setStaged({});
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to form project team');
    }
  };

  const handleUpdateExistingMember = async (
    memberId: string,
    patch: { projectRole?: ProjectRole; allocatedHours?: number },
  ) => {
    try {
      await updateMember.mutateAsync({
        projectId: project.id,
        memberId,
        data: patch,
      });
      toast.success('Squad member updated');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to update squad member');
    }
  };

  const handleRemoveExistingMember = async (memberId: string, name: string) => {
    if (!window.confirm(`Remove ${name} from ${project.name}?`)) return;
    try {
      await removeMember.mutateAsync({ projectId: project.id, memberId });
      toast.success(`Removed ${name} from squad`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to remove squad member');
    }
  };

  return (
    <div className="space-y-4">
      <ProjectManagerAssignmentCard project={project} allMembers={allMembers} />

      <div
        className={`grid gap-4 lg:grid-cols-12 ${
          hasTeamManagePermission && !project.managerMemberId
            ? 'opacity-50 pointer-events-none select-none'
            : ''
        }`}
      >
      {/* Left Pane: Available Staff Multi-Select + Staging Queue (only for roles with team edit access) */}
      {hasTeamManagePermission && (
      <div className="lg:col-span-6 space-y-4">
        <GlassCard noPadding className="overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[var(--border)] px-4 py-3 bg-[var(--bg-surface)]">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-brand-400" />
                <span>Available Organization Staff ({availableMembers.length})</span>
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Select members to include in this project team
              </p>
            </div>
            {canManageTeam && availableMembers.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={handleSelectAllVisible}
                  className="text-brand-400 hover:underline font-medium"
                >
                  Select all
                </button>
                {stagedList.length > 0 && (
                  <>
                    <span className="text-[var(--text-muted)]">·</span>
                    <button
                      type="button"
                      onClick={() => setStaged({})}
                      className="text-red-400 hover:underline font-medium"
                    >
                      Clear ({stagedList.length})
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Search */}
          <div className="border-b border-[var(--border)] bg-[var(--bg-elevated)] px-4 py-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                placeholder="Search by name, role, or department..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-surface)] pl-9 pr-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
              />
            </div>
          </div>

          {/* Staff List */}
          <div className="max-h-[340px] overflow-y-auto divide-y divide-[var(--border-muted)]">
            {availableMembers.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-[var(--text-muted)]">
                {allMembers.length === currentMemberIds.size
                  ? 'All active organization members are already assigned to this project.'
                  : 'No available members match your search.'}
              </div>
            ) : (
              availableMembers.map((m) => {
                const isChecked = Boolean(staged[m.id]);
                return (
                  <label
                    key={m.id}
                    className={`flex items-center justify-between gap-3 px-4 py-2.5 cursor-pointer transition select-none ${
                      isChecked
                        ? 'bg-[var(--brand-muted)]'
                        : 'hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={!canManageTeam}
                        onChange={() => toggleSelectMember(m)}
                        className="rounded border-[var(--border)] text-brand-500"
                      />
                      <Avatar name={m.fullName} color={m.avatarColor} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {m.fullName}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate">
                          {m.companyRole.replaceAll('_', ' ')} · {m.seniority}
                          {m.department ? ` · ${m.department}` : ''}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {m.dailyCapacityHours}h/d
                      </span>
                      <Badge label={m.status} showDot />
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </GlassCard>

        {/* Staging Queue */}
        {canManageTeam && stagedList.length > 0 && (
          <GlassCard className="space-y-3 border-[var(--brand-border)]">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-brand-400">
                Staged Team Additions ({stagedList.length})
              </h3>
              <Button
                size="sm"
                variant="primary"
                loading={batchAssign.isPending}
                onClick={handleCommitSquad}
              >
                <Check className="h-3.5 w-3.5" />
                <span>Add Selected to Squad ({stagedList.length})</span>
              </Button>
            </div>

            <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
              {stagedList.map(({ member, projectRole, allocatedHours }) => (
                <div
                  key={member.id}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Avatar name={member.fullName} color={member.avatarColor} size="sm" />
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--text-primary)] truncate">
                        {member.fullName}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)] truncate">
                        {member.companyRole.replaceAll('_', ' ')}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={projectRole}
                      onChange={(e) =>
                        updateStagedField(member.id, {
                          projectRole: e.target.value as ProjectRole,
                        })
                      }
                      className="rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-brand-500"
                    >
                      {Object.values(ProjectRole).map((r) => (
                        <option key={r} value={r}>
                          {r.replaceAll('_', ' ')}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-1">
                      <input
                        type="number"
                        min={1}
                        max={24}
                        step={0.5}
                        value={allocatedHours}
                        onChange={(e) =>
                          updateStagedField(member.id, {
                            allocatedHours: Number(e.target.value) || 8,
                          })
                        }
                        className="w-10 bg-transparent text-xs font-mono text-[var(--text-primary)] outline-none"
                        title="Daily allocated hours"
                      />
                      <span className="text-[10px] text-[var(--text-muted)]">h/d</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Repo Email Selection */}
            {(project.repoLinks ?? []).length > 0 && (
              <div className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5">
                <div className="flex items-center justify-between mb-1.5 text-[11px]">
                  <span className="flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                    <GitBranch className="h-3.5 w-3.5 text-brand-400" />
                    Repositories to send in onboarding email:
                  </span>
                  <div className="flex items-center gap-2 text-[var(--text-muted)]">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedRepoIds((project.repoLinks ?? []).map((r) => r.id))
                      }
                      className="hover:text-brand-400"
                    >
                      All
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => setSelectedRepoIds([])}
                      className="hover:text-red-400"
                    >
                      None
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {project.repoLinks?.map((repo) => {
                    const checked = selectedRepoIds.includes(repo.id);
                    return (
                      <label
                        key={repo.id}
                        className={`flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] cursor-pointer select-none ${
                          checked
                            ? 'border-[var(--brand-border)] bg-[var(--brand-muted)] text-[var(--text-primary)]'
                            : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedRepoIds((prev) => [...prev, repo.id]);
                            } else {
                              setSelectedRepoIds((prev) => prev.filter((id) => id !== repo.id));
                            }
                          }}
                          className="rounded border-[var(--border)] text-brand-500"
                        />
                        <span className="font-medium">{repo.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </GlassCard>
        )}
      </div>
      )}

      {/* Right Pane: Formed Project Squad */}
      <div className={hasTeamManagePermission ? 'lg:col-span-6' : 'lg:col-span-12'}>
        <GlassCard noPadding className="overflow-hidden h-full flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-3 bg-[var(--bg-surface)]">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-emerald-400" />
                <span>
                  Project Squad — {project.code} ({currentMembers.length})
                </span>
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                {canManageTeam
                  ? 'Adjust squad roles & daily bandwidth before assigning daily work'
                  : 'Read-only view of team members assigned to this project'}
              </p>
            </div>

            {canAssignDailyWork && currentMembers.length > 0 && (
              <Button size="sm" variant="primary" onClick={onProceedToWork}>
                <span>Assign Daily Work</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-muted)]">
            {currentMembers.length === 0 ? (
              <div className="py-16 px-6 text-center">
                <Users className="mx-auto mb-3 h-9 w-9 text-[var(--text-muted)]" />
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  No Squad Members Yet
                </h3>
                <p className="mt-1 text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                  Select team members from the left panel, designate a Tech Lead and Engineers, and click{' '}
                  <strong>Add Selected to Squad</strong>.
                </p>
              </div>
            ) : (
              currentMembers.map((m) => (
                <div
                  key={m.memberId}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--bg-hover)] transition"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <Avatar
                      name={m.fullName ?? m.email ?? 'Member'}
                      color={memberAvatarMap.get(m.memberId) ?? '#5b6cf6'}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {m.fullName ?? m.email ?? m.memberId}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate font-mono">
                        {m.companyRole?.replaceAll('_', ' ') ?? 'Staff'}
                        {m.email ? ` · ${m.email}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {canManageTeam ? (
                      <>
                        <select
                          value={m.projectRole}
                          onChange={(e) =>
                            void handleUpdateExistingMember(m.memberId, {
                              projectRole: e.target.value as ProjectRole,
                            })
                          }
                          className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1 text-xs text-[var(--text-primary)] outline-none focus:border-brand-500"
                        >
                          {Object.values(ProjectRole).map((r) => (
                            <option key={r} value={r}>
                              {r.replaceAll('_', ' ')}
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-1">
                          <input
                            type="number"
                            min={1}
                            max={24}
                            step={0.5}
                            defaultValue={m.allocatedHours ?? 8}
                            onBlur={(e) => {
                              const nextVal = Number(e.target.value);
                              if (
                                Number.isFinite(nextVal) &&
                                nextVal >= 0.5 &&
                                nextVal <= 24 &&
                                nextVal !== (m.allocatedHours ?? 8)
                              ) {
                                void handleUpdateExistingMember(m.memberId, {
                                  allocatedHours: nextVal,
                                });
                              }
                            }}
                            className="w-10 bg-transparent text-xs font-mono text-[var(--text-primary)] outline-none"
                            title="Daily allocated hours (auto-saves on blur)"
                          />
                          <span className="text-[10px] text-[var(--text-muted)]">h</span>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            void handleRemoveExistingMember(
                              m.memberId,
                              m.fullName ?? m.email ?? 'Member',
                            )
                          }
                          className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-400 transition"
                          title="Remove from project"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <Badge label={m.projectRole} />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </GlassCard>
      </div>
      </div>
    </div>
  );
}
