'use client';

import {
  CompanyRole,
  MemberStatus,
  Seniority,
  SystemRole,
  type TeamMemberDto,
} from '@/contracts';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useRoles, useUpdateTeamMember } from '../../../shared/api/queries';
import { Button } from '../../../shared/components/ui/button';
import { Input } from '../../../shared/components/ui/input';
import { Modal } from '../../../shared/components/ui/modal';

const COLOR_SWATCHES = ['#6366f1', '#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6'];

interface EditMemberModalProps {
  member: TeamMemberDto | null;
  open: boolean;
  onClose: () => void;
}

export function EditMemberModal({ member, open, onClose }: EditMemberModalProps) {
  const updateMember = useUpdateTeamMember();
  const { data: rolesData } = useRoles();

  const [fullName, setFullName] = useState('');
  const [companyRole, setCompanyRole] = useState<string>(CompanyRole.FULLSTACK_ENGINEER);
  const [systemRole, setSystemRole] = useState<string>(SystemRole.DEVELOPER);
  const [department, setDepartment] = useState('');
  const [seniority, setSeniority] = useState<Seniority>(Seniority.MID);
  const [dailyCapacityHours, setDailyCapacityHours] = useState(8);
  const [status, setStatus] = useState<MemberStatus>(MemberStatus.ACTIVE);
  const [avatarColor, setAvatarColor] = useState('#6366f1');

  useEffect(() => {
    if (member) {
      setFullName(member.fullName);
      setCompanyRole(member.companyRole || member.systemRole || CompanyRole.FULLSTACK_ENGINEER);
      setSystemRole(member.systemRole ?? SystemRole.DEVELOPER);
      setDepartment(member.department || '');
      setSeniority(member.seniority);
      setDailyCapacityHours(member.dailyCapacityHours);
      setStatus(member.status);
      setAvatarColor(member.avatarColor);
    }
  }, [member]);

  const roleOptions = useMemo(() => {
    const base =
      rolesData && rolesData.length > 0
        ? rolesData.map((r) => ({ code: r.code, name: r.name }))
        : Array.from(new Set([...Object.values(SystemRole), ...Object.values(CompanyRole)])).map((code) => ({
          code,
          name: code.replaceAll('_', ' '),
        }));

    const seen = new Set(base.map((r) => r.code));
    if (companyRole && !seen.has(companyRole)) {
      base.push({ code: companyRole, name: companyRole.replaceAll('_', ' ') });
      seen.add(companyRole);
    }
    if (systemRole && !seen.has(systemRole)) {
      base.push({ code: systemRole, name: systemRole.replaceAll('_', ' ') });
    }
    return base;
  }, [rolesData, companyRole, systemRole]);

  if (!member) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateMember.mutateAsync({
        id: member.id,
        version: member.version,
        data: {
          fullName,
          companyRole,
          systemRole,
          department: department.trim() ? department.trim() : null,
          seniority,
          dailyCapacityHours,
          status,
          avatarColor,
        },
      });
      toast.success('Team member updated successfully');
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to update member');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit Team Member">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Email banner (read-only) */}
        <div className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-3 flex items-center justify-between text-xs">
          <div>
            <div className="text-[10px] uppercase font-semibold text-[var(--text-muted)]">Account Email</div>
            <div className="font-mono text-[var(--text-primary)]">{member.email}</div>
          </div>
          <span className="rounded bg-[var(--brand-muted)] border border-[var(--brand-border)] px-2 py-0.5 text-[10px] font-semibold text-brand-400">
            {systemRole}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Full Name"
            placeholder="Alex Rivera"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">System Access</label>
            <select
              value={systemRole}
              onChange={(e) => setSystemRole(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500 transition"
            >
              {roleOptions.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Company Role</label>
            <select
              value={companyRole}
              onChange={(e) => setCompanyRole(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500 transition"
            >
              {roleOptions.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Seniority</label>
            <select
              value={seniority}
              onChange={(e) => setSeniority(e.target.value as Seniority)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500 transition"
            >
              {Object.values(Seniority).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <Input
              label="Department"
              value={department}
              placeholder="e.g. Engineering"
              onChange={(e) => setDepartment(e.target.value)}
            />
          </div>

          <div>
            <Input
              label="Daily Capacity (hrs)"
              type="number"
              min={1}
              max={24}
              value={dailyCapacityHours}
              onChange={(e) => setDailyCapacityHours(Number(e.target.value))}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Member Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as MemberStatus)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500 transition"
            >
              {Object.values(MemberStatus).map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Avatar Accent Color</label>
          <div className="flex gap-2">
            {COLOR_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setAvatarColor(c)}
                className={`h-7 w-7 rounded-full border-2 transition ${avatarColor === c ? 'scale-110 border-[var(--text-primary)]' : 'border-transparent'
                  }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={updateMember.isPending}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
