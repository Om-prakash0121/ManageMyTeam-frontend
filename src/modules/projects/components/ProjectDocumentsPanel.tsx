'use client';

import type { ProjectDocumentDto } from '@/contracts';
import {
  ArrowRight,
  Eye,
  FileImage,
  FileSpreadsheet,
  FileText,
  Lock,
  Presentation,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import {
  useDeleteProjectDocument,
  useUploadProjectDocument,
} from '../../../shared/api/queries';
import { Button } from '../../../shared/components/ui/button';
import { GlassCard } from '../../../shared/components/ui/glass-card';
import { Modal } from '../../../shared/components/ui/modal';
import {
  MAX_DOCUMENT_SIZE_MB,
  MaxDocumentSizeCallout,
  OversizedFilesWarning,
  formatDocumentBytes,
  partitionSelectedFiles,
  type OversizedFileWarning,
} from './DocumentUploadLimitNotice';
import { InAppDocumentStudyModal } from './InAppDocumentStudyModal';

interface ProjectDocumentsPanelProps {
  projectId: string;
  documents: ProjectDocumentDto[];
  canManage: boolean;
  maxVisible?: number;
  onSeeAll?: () => void;
}

interface PendingUploadItem {
  file: File;
  remark: string;
}

function getFileIcon(ext: string) {
  const e = ext.toLowerCase();
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp'].includes(e)) {
    return <FileImage className="h-4 w-4 text-sky-500" />;
  }
  if (['ppt', 'pptx'].includes(e)) {
    return <Presentation className="h-4 w-4 text-amber-500" />;
  }
  if (['xls', 'xlsx', 'csv', 'tsv'].includes(e)) {
    return <FileSpreadsheet className="h-4 w-4 text-emerald-500" />;
  }
  return <FileText className="h-4 w-4 text-brand-500" />;
}

export function ProjectDocumentsPanel({
  projectId,
  documents,
  canManage,
  maxVisible,
  onSeeAll,
}: ProjectDocumentsPanelProps) {
  const visibleDocuments =
    typeof maxVisible === 'number' ? documents.slice(0, maxVisible) : documents;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadDoc = useUploadProjectDocument();
  const deleteDoc = useDeleteProjectDocument();
  const [studyingDoc, setStudyingDoc] = useState<ProjectDocumentDto | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [pendingUploads, setPendingUploads] = useState<PendingUploadItem[]>([]);
  const [oversizedWarnings, setOversizedWarnings] = useState<OversizedFileWarning[]>([]);
  const [uploading, setUploading] = useState(false);

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(e.target.files ?? []);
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
      setPendingUploads((prev) => {
        const existingKeys = new Set(prev.map((item) => `${item.file.name}:${item.file.size}`));
        const additions = valid
          .filter((f) => !existingKeys.has(`${f.name}:${f.size}`))
          .map((file) => ({ file, remark: '' }));
        return [...prev, ...additions];
      });
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (oversizedWarnings.length > 0) {
      toast.error(`Remove files larger than ${MAX_DOCUMENT_SIZE_MB} MB before uploading.`);
      return;
    }
    if (pendingUploads.length === 0) {
      toast.error('Please select at least one document to upload.');
      return;
    }
    if (pendingUploads.some((item) => !item.remark.trim())) {
      toast.error('Please enter a remark for each document explaining its purpose.');
      return;
    }

    setUploading(true);
    let successCount = 0;
    const failedItems: PendingUploadItem[] = [];
    for (const item of pendingUploads) {
      try {
        await uploadDoc.mutateAsync({
          projectId,
          file: item.file,
          remark: item.remark.trim(),
        });
        successCount += 1;
      } catch (err: unknown) {
        failedItems.push(item);
        const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response
          ?.data?.error?.message;
        toast.error(msg ?? `Failed to upload ${item.file.name}`);
      }
    }
    setUploading(false);

    if (successCount > 0) {
      toast.success(
        `Uploaded ${successCount} study ${successCount === 1 ? 'document' : 'documents'}`,
      );
    }

    if (failedItems.length === 0) {
      setPendingUploads([]);
      setOversizedWarnings([]);
      setUploadModalOpen(false);
    } else {
      setPendingUploads(failedItems);
    }
  };

  const handleCloseUploadModal = () => {
    if (uploading) return;
    setPendingUploads([]);
    setOversizedWarnings([]);
    setUploadModalOpen(false);
  };

  const handleDelete = async (doc: ProjectDocumentDto) => {
    if (!window.confirm(`Remove "${doc.fileName}" from project documents?`)) return;
    try {
      await deleteDoc.mutateAsync({ projectId, documentId: doc.id });
      toast.success('Document removed');
    } catch {
      toast.error('Failed to remove document');
    }
  };

  return (
    <>
      <GlassCard className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Project Study Documents ({documents.length})
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-500">
                <Lock className="h-2.5 w-2.5" />
                View Only
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              Study project specifications, slides, PDFs, and images directly in-app (downloads disabled).
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onSeeAll && documents.length > 0 && (
              <Button type="button" size="sm" variant="outline" onClick={onSeeAll}>
                <span>See All ({documents.length})</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
            {canManage && (
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() => setUploadModalOpen(true)}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Documents</span>
              </Button>
            )}
          </div>
        </div>

        {documents.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--bg-elevated)]/40 py-8 text-center text-xs text-[var(--text-muted)]">
            No documents uploaded for this project yet.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {visibleDocuments.map((doc) => (
              <div
                key={doc.id}
                onClick={() => setStudyingDoc(doc)}
                className="group flex flex-col justify-between overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)]/55 cursor-pointer hover:border-brand-500/45 hover:bg-[var(--bg-elevated)] transition"
              >
                {doc.remark && (
                  <div className="border-b border-[var(--border)]/80 bg-[var(--bg-surface)]/80 px-3.5 py-2.5">
                    <h4 className="text-xs font-semibold text-[var(--text-primary)] leading-snug break-words">
                      {doc.remark}
                    </h4>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-surface)]">
                      {getFileIcon(doc.fileExt)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-[var(--text-secondary)] group-hover:text-brand-500 transition-colors">
                        {doc.fileName}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                        <span className="rounded bg-[var(--bg-surface)] border border-[var(--border)] px-1 font-mono uppercase">
                          {doc.fileExt || 'FILE'}
                        </span>
                        <span className="font-mono">{formatDocumentBytes(doc.fileSize)}</span>
                        {doc.uploadedByName && <span>· {doc.uploadedByName}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--brand-border)] bg-[var(--brand-muted)] px-2.5 py-1 text-[11px] font-medium text-brand-500">
                      <Eye className="h-3 w-3" />
                      <span>Study</span>
                    </span>

                    {canManage && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleDelete(doc);
                        }}
                        className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-400 transition"
                        title="Remove document"
                        aria-label={`Remove ${doc.fileName}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <Modal
        open={uploadModalOpen}
        onClose={handleCloseUploadModal}
        title="Upload Study Documents"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)]">
            Attach one or more files (any format up to {MAX_DOCUMENT_SIZE_MB} MB each) and add a required{' '}
            <strong className="text-[var(--text-primary)]">remark</strong> explaining why each document is useful for the team.
          </p>

          <MaxDocumentSizeCallout />

          <div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFilesSelected}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              className="w-full justify-center gap-1.5 border-dashed py-3 text-xs"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{pendingUploads.length > 0 ? 'Add More Files' : 'Select Document Files'}</span>
            </Button>
          </div>

          <OversizedFilesWarning
            warnings={oversizedWarnings}
            onDismiss={(key) =>
              setOversizedWarnings((prev) => prev.filter((w) => w.key !== key))
            }
          />

          {pendingUploads.length > 0 && (
            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {pendingUploads.map((item, idx) => (
                <div
                  key={`${item.file.name}-${item.file.size}-${idx}`}
                  className="space-y-2 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="shrink-0 rounded border border-[var(--border)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                        {item.file.name.split('.').pop()?.toUpperCase() || 'FILE'}
                      </span>
                      <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {item.file.name}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-[var(--text-muted)]">
                        {formatDocumentBytes(item.file.size)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingUploads((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="rounded p-1 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-400 transition"
                      title="Remove file"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                      Remark <span className="text-red-400">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={500}
                      value={item.remark}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPendingUploads((prev) =>
                          prev.map((entry, i) => (i === idx ? { ...entry, remark: val } : entry)),
                        );
                      }}
                      placeholder="e.g. Database schema & integration flow for backend developers"
                      className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="secondary"
              onClick={handleCloseUploadModal}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={uploading}
              disabled={pendingUploads.length === 0 || oversizedWarnings.length > 0}
            >
              Upload Documents
            </Button>
          </div>
        </form>
      </Modal>

      <InAppDocumentStudyModal
        projectId={projectId}
        document={studyingDoc}
        onClose={() => setStudyingDoc(null)}
      />
    </>
  );
}
