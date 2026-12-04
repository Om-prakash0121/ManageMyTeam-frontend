'use client';

import {
  Permission,
  SystemRole,
  type ProjectDto,
  type TeamMemberDto,
} from '@/contracts';
import { AlertTriangle, CheckCircle2, RefreshCw, Shield, UserCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useAssignProjectManager } from '../../../shared/api/queries';
import { Button } from '../../../shared/components/ui/button';
import { GlassCard } from '../../../shared/components/ui/glass-card';
import { useAuthStore } from '../../../shared/stores/auth.store';

interface ProjectManagerAssignmentCardProps {
  project: ProjectDto;
  allMembers: TeamMemberDto[];
}

export function isEligibleProjectManager(member: TeamMemberDto): boolean {
  const sys = member.systemRole?.toUpperCase() ?? '';
  const comp = member.companyRole?.toUpperCase() ?? '';
  if (sys === SystemRole.SUPER_ADMIN || comp === SystemRole.SUPER_ADMIN) {
    return false;
  }
  return sys === SystemRole.MANAGER || comp === 'MANAGER' || comp === 'PRODUCT_MANAGER';
}

export function ProjectManagerAssignmentCard({
  project,
  allMembers,
}: ProjectManagerAssignmentCardProps) {
  const user = useAuthStore((s) => s.user);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const assignManager = useAssignProjectManager();

  const eligibleManagers = useMemo(
    () => allMembers.filter(isEligibleProjectManager),
    [allMembers],
  );

  const [editing, setEditing] = useState(!project.managerMemberId);
  const [selectedManagerId, setSelectedManagerId] = useState(
    project.managerMemberId ?? eligibleManagers[0]?.id ?? '',
  );

  useEffect(() => {
    setEditing(!project.managerMemberId);
    setSelectedManagerId(project.managerMemberId ?? eligibleManagers[0]?.id ?? '');
  }, [project.id, project.managerMemberId, eligibleManagers]);

  const canAssignManager = hasPermission(Permission.project_manage);
  const isSuperOrAdmin =
    user?.systemRole?.toUpperCase() === SystemRole.SUPER_ADMIN ||
    user?.systemRole?.toUpperCase() === SystemRole.ADMIN;

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedManagerId) {
      toast.error('Please select a Project Manager first');
      return;
    }

    try {
      await assignManager.mutateAsync({
        projectId: project.id,
        data: { managerMemberId: selectedManagerId },
      });
      toast.success('Project Manager assigned — team formation unlocked!');
      setEditing(false);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response
        ?.data?.error?.message;
      toast.error(msg ?? 'Failed to assign project manager');
    }
  };

  if (project.managerMemberId && !editing) {
    return (
      <GlassCard className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-emerald-500/25 bg-emerald-500/[0.04]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shrink-0">
            <UserCheck className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                Assigned Project Manager
              </span>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            </div>
            <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
              {project.managerName ?? 'Project Manager'}
              {project.managerEmail && (
                <span className="ml-2 text-xs font-normal font-mono text-[var(--text-muted)]">
                  {project.managerEmail}
                </span>
              )}
            </div>
          </div>
        </div>

        {canAssignManager && isSuperOrAdmin && (
          <Button
            size="sm"
            variant="secondary"
            type="button"
            onClick={() => setEditing(true)}
            className="self-start sm:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Change Manager</span>
          </Button>
        )}
      </GlassCard>
    );
  }

  return (
    <GlassCard className="border-amber-500/40 bg-amber-500/[0.05] space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
            {project.managerMemberId ? (
              <Shield className="h-4 w-4" />
            ) : (
              <AlertTriangle className="h-4 w-4" />
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              {project.managerMemberId
                ? 'Reassign Project Manager'
                : 'Step 1 (Mandatory): Assign Project Manager'}
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              {project.managerMemberId
                ? 'Choose a different Manager to lead this project.'
                : 'This project was created without a Project Manager. Assign a Manager first before adding team members.'}
            </p>
          </div>
        </div>

        {project.managerMemberId && (
          <Button size="sm" variant="ghost" type="button" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        )}
      </div>

      {!canAssignManager ? (
        <p className="text-xs text-amber-300">
          Waiting for a Super Admin or Admin to assign a Project Manager for this project.
        </p>
      ) : eligibleManagers.length === 0 ? (
        <div className="rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs text-[var(--text-secondary)]">
          No team members with the <strong>MANAGER</strong> role were found. Provision or update a
          member to the <strong>Manager</strong> role on the <strong>Team</strong> page first.
        </div>
      ) : (
        <form onSubmit={handleAssign} className="flex flex-col sm:flex-row gap-2">
          <select
            value={selectedManagerId}
            onChange={(e) => setSelectedManagerId(e.target.value)}
            className="flex-1 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
            required
          >
            <option value="">Select a Project Manager...</option>
            {eligibleManagers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.fullName} — {m.email} ({(m.systemRole ?? m.companyRole ?? 'MANAGER').replaceAll('_', ' ')})
              </option>
            ))}
          </select>

          <Button size="sm" type="submit" loading={assignManager.isPending}>
            <UserCheck className="h-3.5 w-3.5" />
            <span>
              {project.managerMemberId
                ? 'Save Manager'
                : 'Assign Manager & Unlock Team'}
            </span>
          </Button>
        </form>
      )}
    </GlassCard>
  );
}
