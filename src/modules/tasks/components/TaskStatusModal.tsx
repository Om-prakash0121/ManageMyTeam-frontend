'use client';

import { SystemRole, type TaskDto, TaskStatus } from '@/contracts';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { useUpdateTaskStatus } from '../../../shared/api/queries';
import { Badge } from '../../../shared/components/ui/badge';
import { Button } from '../../../shared/components/ui/button';
import { Input } from '../../../shared/components/ui/input';
import { Modal } from '../../../shared/components/ui/modal';
import { useAuthStore } from '../../../shared/stores/auth.store';

const NEXT_STATUSES: Record<TaskStatus, TaskStatus[]> = {
  [TaskStatus.TODO]: [TaskStatus.IN_PROGRESS, TaskStatus.BLOCKED, TaskStatus.DONE],
  [TaskStatus.IN_PROGRESS]: [TaskStatus.IN_REVIEW, TaskStatus.DONE, TaskStatus.BLOCKED, TaskStatus.TODO],
  [TaskStatus.IN_REVIEW]: [TaskStatus.DONE, TaskStatus.IN_PROGRESS, TaskStatus.BLOCKED],
  [TaskStatus.BLOCKED]: [TaskStatus.TODO, TaskStatus.IN_PROGRESS],
  [TaskStatus.DONE]: [TaskStatus.IN_PROGRESS],
};

export function TaskStatusModal({
  task,
  onClose,
}: {
  task: TaskDto | null;
  onClose: () => void;
}) {
  const user = useAuthStore((s) => s.user);
  const updateStatus = useUpdateTaskStatus();
  const [actualMinutes, setActualMinutes] = useState(task?.estimatedMinutes ?? 60);

  if (!task) return null;

  const isSupervisor =
    user?.systemRole === SystemRole.SUPER_ADMIN || user?.systemRole === SystemRole.MANAGER;
  const options = (NEXT_STATUSES[task.status] ?? []).filter(
    (status) => status !== TaskStatus.BLOCKED || isSupervisor,
  );

  const handleTransition = async (next: TaskStatus) => {
    try {
      await updateStatus.mutateAsync({
        id: task.id,
        version: task.version,
        data: {
          status: next,
          actualMinutes: next === TaskStatus.DONE ? actualMinutes : undefined,
        },
      });
      toast.success(`Task moved to ${next.replaceAll('_', ' ')}`);
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Status update failed');
    }
  };

  return (
    <Modal open={Boolean(task)} onClose={onClose} title="Update Task Progress">
      <div className="space-y-4">
        <div>
          {task.projectName && (
            <div className="mb-1.5 inline-flex items-center rounded border border-[var(--brand-border)] bg-[var(--brand-muted)] px-2 py-0.5 text-[10px] font-semibold text-brand-500">
              {task.projectName}
            </div>
          )}
          <h4 className="font-semibold text-[var(--text-primary)]">{task.title}</h4>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{task.description || 'No description'}</p>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)]">Current:</span>
            <Badge label={task.status} showDot />
          </div>
        </div>

        {isSupervisor && (
          <div className="grid grid-cols-2 gap-3 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-3 text-xs">
            <div className="min-w-0">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Assigned By
              </div>
              <div className="mt-0.5 truncate font-medium text-[var(--text-primary)]">
                {task.assignedByName || 'Unknown'}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Assigned To
              </div>
              <div className="mt-0.5 truncate font-medium text-[var(--text-primary)]">
                {task.assigneeName || 'Unassigned'}
              </div>
            </div>
          </div>
        )}

        {task.checklist.length > 0 && (
          <div className="space-y-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-3">
            <div className="text-xs font-medium text-[var(--text-secondary)]">Checklist</div>
            {task.checklist.map((item) => (
              <div key={item.id} className="text-xs text-[var(--text-muted)]">
                • {item.text}
              </div>
            ))}
          </div>
        )}

        <Input
          label="Actual Minutes Spent (if completing)"
          type="number"
          min={1}
          max={2880}
          value={actualMinutes}
          onChange={(e) => setActualMinutes(Number(e.target.value))}
        />

        <div className="space-y-2">
          <div className="text-xs font-medium text-[var(--text-secondary)]">Transition To:</div>
          <div className="flex flex-wrap gap-2">
            {options.map((next) => (
              <Button
                key={next}
                variant={next === TaskStatus.DONE ? 'primary' : 'secondary'}
                size="sm"
                loading={updateStatus.isPending}
                onClick={() => handleTransition(next)}
              >
                {next.replaceAll('_', ' ')}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
