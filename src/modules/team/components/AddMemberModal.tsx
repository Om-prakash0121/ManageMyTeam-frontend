'use client';

import { CompanyRole, Seniority, SystemRole } from '@/contracts';
import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { useProvisionUser, useRoles } from '../../../shared/api/queries';
import { Button } from '../../../shared/components/ui/button';
import { Input } from '../../../shared/components/ui/input';
import { Modal } from '../../../shared/components/ui/modal';

const COLOR_SWATCHES = ['#6366f1', '#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6'];

export function AddMemberModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const provision = useProvisionUser();
  const { data: rolesData } = useRoles();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('Welcome@123');
  const [systemRole, setSystemRole] = useState<string>(SystemRole.DEVELOPER);
  const [companyRole, setCompanyRole] = useState<string>(CompanyRole.FULLSTACK_ENGINEER);
  const [department, setDepartment] = useState('Engineering');
  const [seniority, setSeniority] = useState<Seniority>(Seniority.MID);
  const [dailyCapacityHours, setDailyCapacityHours] = useState(8);
  const [avatarColor, setAvatarColor] = useState('#6366f1');

  const roleOptions = useMemo(() => {
    if (rolesData && rolesData.length > 0) {
      return rolesData.map((r) => ({ code: r.code, name: r.name }));
    }
    const merged = Array.from(new Set([...Object.values(SystemRole), ...Object.values(CompanyRole)]));
    return merged.map((code) => ({ code, name: code.replaceAll('_', ' ') }));
  }, [rolesData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await provision.mutateAsync({
        fullName,
        email,
        password,
        systemRole,
        companyRole,
        department: department || null,
        seniority,
        dailyCapacityHours,
        avatarColor,
      });
      toast.success('Member provisioned! Profile syncing via Outbox event.');
      setFullName('');
      setEmail('');
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to add member');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Provision Team Member">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Full Name"
            placeholder="Alex Rivera"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <Input
            label="Work Email"
            type="email"
            placeholder="alex@company.dev"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Initial Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">System Access</label>
            <select
              value={systemRole}
              onChange={(e) => setSystemRole(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
            >
              {roleOptions.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Company Role</label>
            <select
              value={companyRole}
              onChange={(e) => setCompanyRole(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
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
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
            >
              {Object.values(Seniority).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
          />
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
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Avatar Accent</label>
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
          <Button type="submit" loading={provision.isPending}>
            Provision Member
          </Button>
        </div>
      </form>
    </Modal>
  );
}
