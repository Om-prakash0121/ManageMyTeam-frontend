'use client';

import { Permission, SystemRole } from '@/contracts';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useCreateStandup, useProjects } from '../../../shared/api/queries';
import { Button } from '../../../shared/components/ui/button';
import { Modal } from '../../../shared/components/ui/modal';
import { useAuthStore } from '../../../shared/stores/auth.store';

const MOODS = [
  { val: 1, label: 'Struggling' },
  { val: 2, label: 'Slow' },
  { val: 3, label: 'Steady' },
  { val: 4, label: 'Focused' },
  { val: 5, label: 'In Flow' },
];

export function StandupModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const user = useAuthStore((s) => s.user);

  const { data: projectsData } = useProjects();
  const createStandup = useCreateStandup();
  const projects = projectsData?.items ?? [];

  const [projectId, setProjectId] = useState('');
  const activeProjectId = projectId || projects[0]?.id || '';
  const [yesterdaySummary, setYesterdaySummary] = useState('');
  const [todayPlan, setTodayPlan] = useState('');
  const [blockers, setBlockers] = useState('');
  const [mood, setMood] = useState(4);

  if (!hasPermission(Permission.standup_write) || user?.systemRole === SystemRole.DEVELOPER) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProjectId) return;
    try {
      await createStandup.mutateAsync({
        projectId: activeProjectId,
        yesterdaySummary: yesterdaySummary || null,
        todayPlan,
        blockers: blockers || null,
        mood,
      });
      toast.success('Daily standup logged!');
      setYesterdaySummary('');
      setTodayPlan('');
      setBlockers('');
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to submit standup');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Daily Standup Check-In">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Project</label>
          <select
            value={activeProjectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            What did you complete yesterday?
          </label>
          <textarea
            rows={2}
            value={yesterdaySummary}
            onChange={(e) => setYesterdaySummary(e.target.value)}
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Today&apos;s Plan *
          </label>
          <textarea
            rows={2}
            required
            value={todayPlan}
            onChange={(e) => setTodayPlan(e.target.value)}
            placeholder="Key tasks and milestones for today..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Blockers</label>
          <textarea
            rows={2}
            value={blockers}
            onChange={(e) => setBlockers(e.target.value)}
            placeholder="Any dependencies or risks?"
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Team Pulse</label>
          <div className="grid grid-cols-5 gap-2">
            {MOODS.map((m) => (
              <button
                key={m.val}
                type="button"
                onClick={() => setMood(m.val)}
                className={`rounded-md border px-2 py-2 text-xs font-medium transition ${mood === m.val
                  ? 'border-[var(--brand-border)] bg-[var(--brand-muted)] text-brand-400'
                  : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={createStandup.isPending}>
            Submit Standup
          </Button>
        </div>
      </form>
    </Modal>
  );
}
