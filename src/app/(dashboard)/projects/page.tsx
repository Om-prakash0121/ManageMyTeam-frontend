'use client';

import { Permission, type ProjectDto, ProjectPriority, ProjectStatus, SystemRole } from '@/contracts';
import {
  ArrowRight,
  Calendar,
  FolderKanban,
  LayoutGrid,
  LayoutList,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { CreateProjectModal } from '../../../modules/projects/components/CreateProjectModal';
import { EditProjectModal } from '../../../modules/projects/components/EditProjectModal';
import { useDeleteProject, useProjectsPaginated } from '../../../shared/api/queries';
import { Badge } from '../../../shared/components/ui/badge';
import { Button } from '../../../shared/components/ui/button';
import { Modal } from '../../../shared/components/ui/modal';
import { Pagination } from '../../../shared/components/ui/pagination';
import { useAuthStore } from '../../../shared/stores/auth.store';

export default function ProjectsPage() {
  const user = useAuthStore((s) => s.user);
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const deleteProject = useDeleteProject();
  const canEditOrDeleteProject =
    user?.systemRole === SystemRole.SUPER_ADMIN || user?.systemRole === SystemRole.MANAGER;
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectDto | null>(null);
  const [deletingProject, setDeletingProject] = useState<ProjectDto | null>(null);

  const handleConfirmDelete = async () => {
    if (!deletingProject) return;
    try {
      await deleteProject.mutateAsync(deletingProject.id);
      toast.success(`Deleted project "${deletingProject.name}"`);
      setDeletingProject(null);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to delete project');
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, priorityFilter, pageSize]);

  const { data, isLoading } = useProjectsPaginated({
    page,
    limit: pageSize,
    search: debouncedSearch || undefined,
    status: statusFilter || undefined,
    priority: priorityFilter || undefined,
  });

  const paginatedProjects = data?.items ?? [];
  const pagination = data?.pagination;
  const totalItems = pagination?.total ?? paginatedProjects.length;
  const totalPages = pagination?.totalPages ?? 1;
  const safePage = pagination?.page ?? page;

  useEffect(() => {
    if (pagination && page > pagination.totalPages) {
      setPage(pagination.totalPages);
    }
  }, [pagination, page]);

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">Projects</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            Manage initiatives, assign cross-functional talent, and track delivery milestones
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* View Mode Toggle */}
          <div className="flex items-center rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5">
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
                viewMode === 'list'
                  ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              title="List View"
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${
                viewMode === 'grid'
                  ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Grid</span>
            </button>
          </div>

          {hasPermission(Permission.project_write) && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              <span>New Project</span>
            </Button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            placeholder="Search projects by name, code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] pl-9 pr-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500 transition"
        >
          <option value="">All Statuses</option>
          {Object.values(ProjectStatus).map((s) => (
            <option key={s} value={s}>
              {s.replaceAll('_', ' ')}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500 transition"
        >
          <option value="">All Priorities</option>
          {Object.values(ProjectPriority).map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {/* Projects: List View vs Grid View */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12 text-sm text-[var(--text-muted)]">
          <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
          Loading project portfolio...
        </div>
      ) : paginatedProjects.length === 0 ? (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] py-8 text-center">
          <FolderKanban className="mx-auto mb-3 h-10 w-10 text-[var(--text-muted)]" />
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">No projects found</h3>
          <p className="mt-1 text-xs text-[var(--text-muted)] max-w-sm mx-auto">
            {search || statusFilter || priorityFilter
              ? 'No projects match your current filters.'
              : hasPermission(Permission.project_write)
                ? 'Launch your first project to start assigning developers.'
                : 'You have not been assigned to any projects yet.'}
          </p>
          {hasPermission(Permission.project_write) && (
            <div className="mt-4">
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Launch First Project
              </Button>
            </div>
          )}
        </div>
      ) : viewMode === 'list' ? (
        /* ======================== PROJECT LIST VIEW ======================== */
        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-3 py-2 font-medium w-14 whitespace-nowrap">Sl. No.</th>
                  <th className="px-3 py-2 font-medium">Project</th>
                  <th className="px-3 py-2 font-medium">Priority</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Team Members</th>
                  <th className="px-3 py-2 font-medium">Target Due Date</th>
                  <th className="px-3 py-2 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-muted)]">
                {paginatedProjects.map((proj, idx) => {
                  const slNo = (safePage - 1) * pageSize + idx + 1;
                  return (
                  <tr
                    key={proj.id}
                    className="hover:bg-[var(--bg-hover)] transition-colors duration-100 group"
                  >
                    <td className="px-3 py-2.5 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                      {slNo}
                    </td>
                    {/* Project Name & Code */}
                    <td className="px-3 py-2.5">
                      <Link href={`/projects/${proj.id}`} className="block">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-[var(--brand-muted)] border border-[var(--brand-border)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-brand-400">
                            {proj.code}
                          </span>
                          <span className="font-medium text-[var(--text-primary)] text-sm group-hover:text-brand-400 transition-colors">
                            {proj.name}
                          </span>
                        </div>
                        {proj.description && (
                          <div className="mt-0.5 text-xs text-[var(--text-muted)] line-clamp-1 max-w-md">
                            {proj.description}
                          </div>
                        )}
                      </Link>
                    </td>

                    {/* Priority */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge label={proj.priority} />
                    </td>

                    {/* Status */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge label={proj.status} showDot />
                    </td>

                    {/* Members */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                          <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          <span>{proj.members?.length ?? 0} member{proj.members?.length === 1 ? '' : 's'}</span>
                        </div>
                        {!proj.managerMemberId ? (
                          <span className="rounded bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-medium text-amber-400">
                            Needs Manager
                          </span>
                        ) : proj.managerName ? (
                          <span className="text-[11px] text-[var(--text-muted)]">
                            Mgr: {proj.managerName}
                          </span>
                        ) : null}
                      </div>
                    </td>

                    {/* Target Date */}
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-[var(--text-muted)] font-mono">
                      {proj.targetDate ? (
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{proj.targetDate}</span>
                        </span>
                      ) : (
                        <span className="text-[var(--text-muted)]">—</span>
                      )}
                    </td>

                    {/* Action buttons */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {canEditOrDeleteProject && (
                          <>
                            <button
                              type="button"
                              onClick={() => setEditingProject(proj)}
                              className="inline-flex items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] hover:border-brand-500/40 hover:text-brand-400 transition"
                              title="Edit project"
                              aria-label={`Edit ${proj.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingProject(proj)}
                              className="inline-flex items-center justify-center rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-1.5 text-[var(--text-secondary)] hover:border-red-500/40 hover:text-red-400 transition"
                              title="Delete project"
                              aria-label={`Delete ${proj.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        <Link
                          href={`/projects/${proj.id}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-brand-500/30 hover:text-brand-400 transition"
                        >
                          <span>Open</span>
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ======================== PROJECT GRID VIEW ======================== */
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {paginatedProjects.map((proj, idx) => {
            const slNo = (safePage - 1) * pageSize + idx + 1;
            return (
            <Link key={proj.id} href={`/projects/${proj.id}`} className="group block h-full">
              <div className="flex h-full flex-col justify-between rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-4 shadow-card transition-all duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[var(--bg-elevated)] border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-muted)]">
                        #{slNo}
                      </span>
                      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--brand-muted)] border border-[var(--brand-border)] text-brand-400">
                        <FolderKanban className="h-4 w-4" />
                      </div>
                      <span className="rounded bg-[var(--brand-muted)] border border-[var(--brand-border)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-brand-400">
                        {proj.code}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      <Badge label={proj.priority} />
                      <Badge label={proj.status} showDot />
                    </div>
                  </div>

                  <h3 className="mt-3 text-sm font-semibold text-[var(--text-primary)] group-hover:text-brand-400 transition-colors">
                    {proj.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)] leading-relaxed">
                    {proj.description || 'No description provided for this project.'}
                  </p>
                </div>

                <div className="mt-4 border-t border-[var(--border-muted)] pt-3 flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5" />
                      <span>{proj.members?.length ?? 0} members</span>
                    </div>
                    {!proj.managerMemberId && (
                      <span className="rounded bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-medium text-amber-400">
                        Needs Manager
                      </span>
                    )}
                  </div>
                  {proj.targetDate && (
                    <div className="flex items-center gap-1.5 font-mono">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>{proj.targetDate}</span>
                    </div>
                  )}
                  {canEditOrDeleteProject && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setEditingProject(proj);
                        }}
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-brand-400 transition"
                        title="Edit project"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDeletingProject(proj);
                        }}
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-400 transition"
                        title="Delete project"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </Link>
            );
          })}
        </div>
      )}

      {!isLoading && totalItems > 0 && (
        <Pagination
          currentPage={safePage}
          totalItems={totalItems}
          pageSize={pagination?.limit ?? pageSize}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          itemLabel="projects"
        />
      )}

      <CreateProjectModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <EditProjectModal project={editingProject} onClose={() => setEditingProject(null)} />
      <Modal
        open={Boolean(deletingProject)}
        onClose={() => setDeletingProject(null)}
        title="Delete Project"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">
            Are you sure you want to delete{' '}
            <strong className="text-[var(--text-primary)]">{deletingProject?.name}</strong>? This
            removes its squad memberships, tasks, and documents permanently.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeletingProject(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleteProject.isPending}
              onClick={() => void handleConfirmDelete()}
            >
              Delete Project
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
