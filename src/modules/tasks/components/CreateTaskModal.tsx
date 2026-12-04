'use client';

import { Permission, ProjectRole, SystemRole, TaskPriority } from '@/contracts';
import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useCreateTask, useProjects, useTeamMembers } from '../../../shared/api/queries';
import { Button } from '../../../shared/components/ui/button';
import { Input } from '../../../shared/components/ui/input';
import { Modal } from '../../../shared/components/ui/modal';
import { useAuthStore } from '../../../shared/stores/auth.store';

export function CreateTaskModal({
  open,
  onClose,
  defaultProjectId,
}: {
  open: boolean;
  onClose: () => void;
  defaultProjectId?: string;
}) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const isGlobalAssign = hasPermission(Permission.task_assign);

  const { data: projectsData } = useProjects();
  const { data: teamData } = useTeamMembers();
  const createTask = useCreateTask();
  const projects = projectsData?.items ?? [];

  const assignableProjects = isGlobalAssign
    ? projects
    : projects.filter((p) =>
        p.members?.some(
          (m) =>
            (m.memberId === profile?.id || (user?.email && m.email === user.email)) &&
            m.projectRole === ProjectRole.TECH_LEAD,
        ),
      );

  const [projectId, setProjectId] = useState(defaultProjectId ?? '');

  useEffect(() => {
    if (defaultProjectId) {
      setProjectId(defaultProjectId);
    }
  }, [defaultProjectId]);

  const activeProjectId = projectId || assignableProjects[0]?.id || '';
  const selectedProject = assignableProjects.find((p) => p.id === activeProjectId);
  const teamMemberMap = new Map((teamData?.items ?? []).map((tm) => [tm.id, tm]));
  const projectMembers = (selectedProject?.members ?? []).filter((m) => {
    const staff = teamMemberMap.get(m.memberId);
    return (
      m.companyRole?.toUpperCase() !== SystemRole.SUPER_ADMIN &&
      staff?.systemRole?.toUpperCase() !== SystemRole.SUPER_ADMIN &&
      staff?.companyRole?.toUpperCase() !== SystemRole.SUPER_ADMIN
    );
  });

  const [assigneeMemberId, setAssigneeMemberId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.MEDIUM);
  const [taskDate, setTaskDate] = useState(new Date().toISOString().slice(0, 10));
  const [estimatedMinutes, setEstimatedMinutes] = useState(90);
  const [checklist, setChecklist] = useState<Array<{ id: string; text: string; completed: boolean }>>(
    [],
  );
  const [newCheckItem, setNewCheckItem] = useState('');

  const resolvedAssignee = assigneeMemberId || projectMembers[0]?.memberId || '';

  const addChecklistItem = () => {
    if (!newCheckItem.trim()) return;
    setChecklist((prev) => [
      ...prev,
      { id: String(Date.now()), text: newCheckItem.trim(), completed: false },
    ]);
    setNewCheckItem('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProjectId || !resolvedAssignee) {
      toast.error('Select a project with at least one assigned member');
      return;
    }
    try {
      await createTask.mutateAsync({
        projectId: activeProjectId,
        assigneeMemberId: resolvedAssignee,
        title,
        description: description || null,
        priority,
        taskDate,
        dueDate: taskDate,
        estimatedMinutes,
        checklist,
      });
      toast.success('Daily task assigned!');
      setTitle('');
      setDescription('');
      setChecklist([]);
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to assign task');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Assign Daily Task">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Task Title"
          placeholder="Implement API rate limiting middleware"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Project</label>
            <select
              value={activeProjectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setAssigneeMemberId('');
              }}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
            >
              {assignableProjects.length === 0 && <option value="">No authorized projects</option>}
              {assignableProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Assign To</label>
            <select
              value={resolvedAssignee}
              onChange={(e) => setAssigneeMemberId(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
            >
              {projectMembers.length === 0 && <option value="">No project members</option>}
              {projectMembers.map((m) => (
                <option key={m.memberId} value={m.memberId}>
                  {m.fullName ?? m.memberId} ({m.projectRole})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Instructions</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Technical notes or acceptance criteria..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
            >
              {Object.values(TaskPriority).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Task Date"
            type="date"
            value={taskDate}
            onChange={(e) => setTaskDate(e.target.value)}
            required
          />
          <Input
            label="Est. Minutes"
            type="number"
            min={5}
            max={1440}
            value={estimatedMinutes}
            onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-[var(--text-secondary)]">Subtask Checklist</label>
          <div className="flex gap-2">
            <input
              value={newCheckItem}
              onChange={(e) => setNewCheckItem(e.target.value)}
              placeholder="Add checklist step..."
              className="flex-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
            />
            <Button type="button" variant="secondary" size="sm" onClick={addChecklistItem}>
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </div>
          {checklist.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-secondary)]"
            >
              <span>{item.text}</span>
              <button
                type="button"
                onClick={() => setChecklist((prev) => prev.filter((i) => i.id !== item.id))}
                className="text-[var(--text-muted)] hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={createTask.isPending}>
            Assign Task
          </Button>
        </div>
      </form>
    </Modal>
  );
}
