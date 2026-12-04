'use client';

import {
  ProjectPriority,
  ProjectStatus,
  type ProjectDto,
  type ProjectRepoLink,
} from '@/contracts';
import { GitBranch, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useUpdateProject } from '../../../shared/api/queries';
import { Button } from '../../../shared/components/ui/button';
import { Input } from '../../../shared/components/ui/input';
import { Modal } from '../../../shared/components/ui/modal';

interface CustomRepoItem {
  id: string;
  label: string;
  url: string;
}

export function EditProjectModal({
  project,
  onClose,
}: {
  project: ProjectDto | null;
  onClose: () => void;
}) {
  const updateProject = useUpdateProject();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>(ProjectStatus.ACTIVE);
  const [priority, setPriority] = useState<ProjectPriority>(ProjectPriority.MEDIUM);
  const [startDate, setStartDate] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [frontendUrl, setFrontendUrl] = useState('');
  const [backendUrl, setBackendUrl] = useState('');
  const [customRepos, setCustomRepos] = useState<CustomRepoItem[]>([]);

  useEffect(() => {
    if (!project) return;
    setName(project.name);
    setDescription(project.description ?? '');
    setStatus(project.status);
    setPriority(project.priority);
    setStartDate(project.startDate ?? '');
    setTargetDate(project.targetDate ?? '');

    const links = project.repoLinks ?? [];
    const fe = links.find((r) => r.id === 'frontend' || r.label.toLowerCase() === 'frontend');
    const be = links.find((r) => r.id === 'backend' || r.label.toLowerCase() === 'backend');
    setFrontendUrl(fe?.url ?? '');
    setBackendUrl(be?.url ?? '');
    setCustomRepos(
      links
        .filter((r) => r !== fe && r !== be)
        .map((r) => ({ id: r.id, label: r.label, url: r.url })),
    );
  }, [project]);

  if (!project) return null;

  const handleAddCustomRepo = () => {
    setCustomRepos((prev) => [...prev, { id: `repo_${Date.now()}`, label: '', url: '' }]);
  };

  const handleUpdateCustomRepo = (id: string, field: 'label' | 'url', value: string) => {
    setCustomRepos((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const handleRemoveCustomRepo = (id: string) => {
    setCustomRepos((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const repoLinks: ProjectRepoLink[] = [];
    if (frontendUrl.trim()) {
      repoLinks.push({ id: 'frontend', label: 'Frontend', url: frontendUrl.trim() });
    }
    if (backendUrl.trim()) {
      repoLinks.push({ id: 'backend', label: 'Backend', url: backendUrl.trim() });
    }
    for (const cr of customRepos) {
      if (cr.url.trim()) {
        repoLinks.push({
          id: cr.id,
          label: cr.label.trim() || 'Repository',
          url: cr.url.trim(),
        });
      }
    }

    try {
      await updateProject.mutateAsync({
        id: project.id,
        version: project.version,
        data: {
          name: name.trim(),
          description: description.trim() || null,
          status,
          priority,
          startDate: startDate || null,
          targetDate: targetDate || null,
          repoLinks,
        },
      });
      toast.success('Project updated successfully');
      onClose();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to update project');
    }
  };

  return (
    <Modal open={Boolean(project)} onClose={onClose} title={`Edit Project — ${project.code}`} maxWidth="max-w-xl">
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <Input
          label="Project Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
            Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Scope, goals, and key deliverables..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
            >
              {Object.values(ProjectStatus).map((s) => (
                <option key={s} value={s}>
                  {s.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as ProjectPriority)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
            >
              {Object.values(ProjectPriority).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Start Date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Input
            label="Target Date"
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--brand-muted)] text-brand-400 border border-[var(--brand-border)]">
                <GitBranch className="h-3.5 w-3.5" />
              </div>
              <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                GitHub Repository URLs
              </h3>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleAddCustomRepo}
              className="gap-1 text-xs h-7"
            >
              <Plus className="h-3 w-3" />
              <span>Add URL</span>
            </Button>
          </div>

          <Input
            label="Frontend GitHub URL"
            placeholder="https://github.com/organization/frontend-repo"
            value={frontendUrl}
            onChange={(e) => setFrontendUrl(e.target.value)}
            type="url"
          />

          <Input
            label="Backend GitHub URL"
            placeholder="https://github.com/organization/backend-repo"
            value={backendUrl}
            onChange={(e) => setBackendUrl(e.target.value)}
            type="url"
          />

          {customRepos.map((repo) => (
            <div key={repo.id} className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Label"
                value={repo.label}
                onChange={(e) => handleUpdateCustomRepo(repo.id, 'label', e.target.value)}
                className="w-1/3 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-brand-500"
              />
              <input
                type="url"
                placeholder="https://github.com/..."
                value={repo.url}
                onChange={(e) => handleUpdateCustomRepo(repo.id, 'url', e.target.value)}
                className="flex-1 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-brand-500"
              />
              <button
                type="button"
                onClick={() => handleRemoveCustomRepo(repo.id)}
                className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-red-400 transition"
                title="Remove repository"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={updateProject.isPending}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
