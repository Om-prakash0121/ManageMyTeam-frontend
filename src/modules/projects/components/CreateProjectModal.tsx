'use client';

import React, { useRef, useState } from 'react';
import {
  ProjectPriority,
  ProjectStatus,
  SystemRole,
  type ProjectRepoLink,
} from '@/contracts';
import { FileText, GitBranch, Lock, Plus, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  useCreateProject,
  useUploadProjectDocument,
} from '../../../shared/api/queries';
import { Button } from '../../../shared/components/ui/button';
import { Input } from '../../../shared/components/ui/input';
import { Modal } from '../../../shared/components/ui/modal';
import { useAuthStore } from '../../../shared/stores/auth.store';
import {
  MAX_DOCUMENT_SIZE_MB,
  MaxDocumentSizeCallout,
  OversizedFilesWarning,
  formatDocumentBytes,
  partitionSelectedFiles,
  type OversizedFileWarning,
} from './DocumentUploadLimitNotice';

interface CustomRepoItem {
  id: string;
  label: string;
  url: string;
}

interface PendingProjectDocument {
  file: File;
  remark: string;
}

export function CreateProjectModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const createProject = useCreateProject();
  const uploadDocument = useUploadProjectDocument();
  const docInputRef = useRef<HTMLInputElement>(null);
  const isManagerCreator = user?.systemRole?.toUpperCase() === SystemRole.MANAGER;
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<ProjectPriority>(ProjectPriority.MEDIUM);
  const [startDate, setStartDate] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [openSquadPlannerAfter, setOpenSquadPlannerAfter] = useState(true);
  const [pendingFiles, setPendingFiles] = useState<PendingProjectDocument[]>([]);
  const [oversizedWarnings, setOversizedWarnings] = useState<OversizedFileWarning[]>([]);
  const [uploadingDocs, setUploadingDocs] = useState(false);

  // GitHub repository links
  const [frontendUrl, setFrontendUrl] = useState('');
  const [backendUrl, setBackendUrl] = useState('');
  const [customRepos, setCustomRepos] = useState<CustomRepoItem[]>([]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!code || code === val.slice(0, -1).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)) {
      setCode(
        val
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .slice(0, 6),
      );
    }
  };

  const handleAddCustomRepo = () => {
    setCustomRepos((prev) => [
      ...prev,
      {
        id: `repo_${Date.now()}`,
        label: '',
        url: '',
      },
    ]);
  };

  const handleUpdateCustomRepo = (id: string, field: 'label' | 'url', value: string) => {
    setCustomRepos((prev) =>
      prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)),
    );
  };

  const handleRemoveCustomRepo = (id: string) => {
    setCustomRepos((prev) => prev.filter((r) => r.id !== id));
  };

  const handleFilesSelected = (filesList: FileList | null) => {
    const incoming = Array.from(filesList ?? []);
    if (incoming.length === 0) return;

    const { valid, oversized } = partitionSelectedFiles(incoming);
    if (oversized.length > 0) {
      setOversizedWarnings((prev) => {
        const keys = new Set(prev.map((w) => w.key));
        return [...prev, ...oversized.filter((w) => !keys.has(w.key))];
      });
      toast.error(
        oversized.length === 1
          ? `"${oversized[0]!.name}" exceeds the ${MAX_DOCUMENT_SIZE_MB} MB limit and cannot be uploaded.`
          : `${oversized.length} files exceed the ${MAX_DOCUMENT_SIZE_MB} MB limit and cannot be uploaded.`,
      );
    }

    if (valid.length > 0) {
      setPendingFiles((prev) => {
        const existingKeys = new Set(prev.map((item) => `${item.file.name}:${item.file.size}`));
        const additions = valid
          .filter((f) => !existingKeys.has(`${f.name}:${f.size}`))
          .map((file) => ({ file, remark: '' }));
        return [...prev, ...additions];
      });
    }
    if (docInputRef.current) docInputRef.current.value = '';
  };

  const handleUpdatePendingRemark = (index: number, remark: string) => {
    setPendingFiles((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, remark } : item)),
    );
  };

  const handleRemovePendingFile = (index: number) => {
    setPendingFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const resetForm = () => {
    setName('');
    setCode('');
    setDescription('');
    setStartDate('');
    setTargetDate('');
    setFrontendUrl('');
    setBackendUrl('');
    setCustomRepos([]);
    setPendingFiles([]);
    setOversizedWarnings([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (oversizedWarnings.length > 0) {
      toast.error(`Remove files larger than ${MAX_DOCUMENT_SIZE_MB} MB before launching.`);
      return;
    }
    if (pendingFiles.some((item) => !item.remark.trim())) {
      toast.error('Please enter a remark explaining the purpose of each attached document.');
      return;
    }

    // Collect all valid repository links
    const repoLinks: ProjectRepoLink[] = [];
    if (frontendUrl.trim()) {
      repoLinks.push({
        id: 'frontend',
        label: 'Frontend',
        url: frontendUrl.trim(),
      });
    }
    if (backendUrl.trim()) {
      repoLinks.push({
        id: 'backend',
        label: 'Backend',
        url: backendUrl.trim(),
      });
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
      const created = await createProject.mutateAsync({
        name,
        code,
        description: description || null,
        status: ProjectStatus.ACTIVE,
        priority,
        startDate: startDate || null,
        targetDate: targetDate || null,
        repoLinks: repoLinks.length > 0 ? repoLinks : undefined,
      });

      if (created?.id && pendingFiles.length > 0) {
        setUploadingDocs(true);
        let failedCount = 0;
        for (const item of pendingFiles) {
          try {
            await uploadDocument.mutateAsync({
              projectId: created.id,
              file: item.file,
              remark: item.remark.trim(),
            });
          } catch {
            failedCount += 1;
          }
        }
        setUploadingDocs(false);
        if (failedCount > 0) {
          toast.error(`Project created, but ${failedCount} document(s) failed to upload.`);
        } else {
          toast.success(
            `Project launched with ${pendingFiles.length} study ${pendingFiles.length === 1 ? 'document' : 'documents'}!`,
          );
        }
      } else {
        toast.success('Project launched successfully!');
      }

      resetForm();
      onClose();
      if (openSquadPlannerAfter && created?.id) {
        router.push(`/work-planner?projectId=${created.id}&step=team`);
      }
    } catch (err: unknown) {
      setUploadingDocs(false);
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to create project');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create New Project" maxWidth="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name & Code */}
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <Input
              label="Project Name"
              placeholder="e.g. Hyperion Gateway"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              required
            />
          </div>
          <Input
            label="Code"
            placeholder="HYP"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            required
          />
        </div>

        {/* Description */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Scope, goals, and key deliverables..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        {/* Priority & Dates */}
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as ProjectPriority)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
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

        {/* GitHub Repository Links Section */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--brand-muted)] text-brand-400 border border-[var(--brand-border)]">
                <GitBranch className="h-3.5 w-3.5" />
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                  GitHub Repository URLs
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Configure repository links to share with team members during project assignment.
                </p>
              </div>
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

          {/* Frontend GitHub URL */}
          <div>
            <Input
              label="Frontend GitHub URL"
              placeholder="https://github.com/organization/frontend-repo"
              value={frontendUrl}
              onChange={(e) => setFrontendUrl(e.target.value)}
              type="url"
            />
          </div>

          {/* Backend GitHub URL */}
          <div>
            <Input
              label="Backend GitHub URL"
              placeholder="https://github.com/organization/backend-repo"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              type="url"
            />
          </div>

          {/* Dynamic Additional Repositories */}
          {customRepos.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[var(--border-muted)]">
              <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                Additional Repositories
              </span>
              {customRepos.map((repo) => (
                <div key={repo.id} className="flex items-center gap-2">
                  <div className="w-1/3">
                    <input
                      type="text"
                      placeholder="Label (e.g. Mobile)"
                      value={repo.label}
                      onChange={(e) => handleUpdateCustomRepo(repo.id, 'label', e.target.value)}
                      className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
                    />
                  </div>
                  <div className="flex-1">
                    <input
                      type="url"
                      placeholder="https://github.com/organization/custom-repo"
                      value={repo.url}
                      onChange={(e) => handleUpdateCustomRepo(repo.id, 'url', e.target.value)}
                      className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomRepo(repo.id)}
                    className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-red-400 hover:bg-[var(--bg-hover)] transition"
                    title="Remove repository"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Project Study Documents Section (Any format, view-only for team) */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--brand-muted)] text-brand-400 border border-[var(--brand-border)]">
                <FileText className="h-3.5 w-3.5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                    Project Documents
                  </h3>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-500">
                    <Lock className="h-2.5 w-2.5" />
                    In-App Study Only
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Upload .pdf, .pptx, .docx, .xlsx, .jpg, .png, or any format with a required remark (view-only, no download).
                </p>
              </div>
            </div>

            <input
              ref={docInputRef}
              type="file"
              multiple
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => docInputRef.current?.click()}
              className="gap-1 text-xs h-7"
            >
              <Upload className="h-3 w-3" />
              <span>Select Files</span>
            </Button>
          </div>

          <MaxDocumentSizeCallout />

          <OversizedFilesWarning
            warnings={oversizedWarnings}
            onDismiss={(key) =>
              setOversizedWarnings((prev) => prev.filter((w) => w.key !== key))
            }
          />

          {pendingFiles.length > 0 && (
            <div className="space-y-2 pt-1.5 border-t border-[var(--border-muted)] max-h-56 overflow-y-auto">
              {pendingFiles.map((item, idx) => {
                const { file, remark } = item;
                const ext = file.name.split('.').pop()?.toUpperCase() || 'FILE';
                const sizeLabel = formatDocumentBytes(file.size);
                return (
                  <div
                    key={`${file.name}-${file.size}-${idx}`}
                    className="space-y-1.5 rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="shrink-0 rounded bg-[var(--bg-elevated)] border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-secondary)]">
                          {ext}
                        </span>
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {file.name}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                          {sizeLabel}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePendingFile(idx)}
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-400 transition"
                        title="Remove file"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div>
                      <input
                        type="text"
                        required
                        maxLength={500}
                        value={remark}
                        onChange={(e) => handleUpdatePendingRemark(idx, e.target.value)}
                        placeholder="Remark * — Explain why this document is useful (e.g. Architecture & API specs)"
                        className="w-full rounded border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/20"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Role-aware workflow indicator */}
        <div className="flex items-start gap-2 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-secondary)]">
          <ShieldCheck className="h-4 w-4 text-brand-400 shrink-0 mt-0.5" />
          <span>
            {isManagerCreator ? (
              <>
                Detected role: <strong className="text-[var(--text-primary)]">Manager</strong> — you
                will be automatically assigned as Project Manager and can form your team directly.
              </>
            ) : (
              <>
                Detected role:{' '}
                <strong className="text-[var(--text-primary)]">
                  {user?.systemRole?.replaceAll('_', ' ') ?? 'Admin'}
                </strong>{' '}
                — after launching this project, assigning a <strong className="text-[var(--text-primary)]">Project Manager</strong> is mandatory before forming a team.
              </>
            )}
          </span>
        </div>

        {/* Post-launch workflow option */}
        <label className="flex items-center gap-2 rounded-md border border-[var(--brand-border)] bg-[var(--brand-muted)] px-3 py-2 text-xs text-[var(--text-primary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={openSquadPlannerAfter}
            onChange={(e) => setOpenSquadPlannerAfter(e.target.checked)}
            className="rounded border-[var(--border)] text-brand-500"
          />
          <span>
            {isManagerCreator
              ? 'Continue to Squad & Daily Work after launch to form team & assign tasks'
              : 'Continue to Squad & Daily Work after launch to assign Manager & form team'}
          </span>
        </label>

        {/* Modal Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            loading={createProject.isPending || uploadingDocs}
            disabled={oversizedWarnings.length > 0}
          >
            {uploadingDocs ? 'Uploading Documents...' : 'Launch Project'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
