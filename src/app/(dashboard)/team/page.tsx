'use client';

import {
  AppModule,
  CompanyRole,
  MemberStatus,
  Permission,
  SystemRole,
  type TeamMemberDto,
} from '@/contracts';
import {
  AlertTriangle,
  Clock,
  LayoutGrid,
  LayoutList,
  Pencil,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { AddMemberModal } from '../../../modules/team/components/AddMemberModal';
import { EditMemberModal } from '../../../modules/team/components/EditMemberModal';
import {
  useDeleteTeamMember,
  useRoles,
  useTeamMembersPaginated,
  useTeamSummary,
} from '../../../shared/api/queries';
import { Avatar } from '../../../shared/components/ui/avatar';
import { Badge } from '../../../shared/components/ui/badge';
import { Button } from '../../../shared/components/ui/button';
import { GlassCard } from '../../../shared/components/ui/glass-card';
import { Modal } from '../../../shared/components/ui/modal';
import { Pagination } from '../../../shared/components/ui/pagination';
import { ModuleGuard } from '../../../shared/components/layout/module-guard';
import { useAuthStore } from '../../../shared/stores/auth.store';

export default function TeamPage() {
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);

  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [modalOpen, setModalOpen] = useState(false);

  const [editingMember, setEditingMember] = useState<TeamMemberDto | null>(null);
  const [deletingMember, setDeletingMember] = useState<TeamMemberDto | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, roleFilter, statusFilter, pageSize]);

  const { data: teamData, isLoading } = useTeamMembersPaginated({
    page,
    limit: pageSize,
    search: debouncedSearch || undefined,
    companyRole: roleFilter || undefined,
    status: statusFilter || undefined,
  });
  const { data: summary } = useTeamSummary();
  const { data: rolesData } = useRoles();
  const deleteMember = useDeleteTeamMember();

  const roleOptions = useMemo(() => {
    if (rolesData && rolesData.length > 0) {
      return rolesData.map((r) => ({ code: r.code, name: r.name, color: r.color }));
    }
    return Object.values(CompanyRole).map((code) => ({
      code,
      name: code.replaceAll('_', ' '),
      color: '#5b6cf6',
    }));
  }, [rolesData]);

  const roleMetaMap = useMemo(
    () => new Map(roleOptions.map((r) => [r.code, r])),
    [roleOptions],
  );

  const canManageUsers =
    hasPermission(Permission.auth_manage_users) ||
    hasPermission(Permission.team_write) ||
    user?.systemRole === SystemRole.SUPER_ADMIN;

  const paginatedMembers = teamData?.items ?? [];
  const pagination = teamData?.pagination;
  const totalItems = pagination?.total ?? paginatedMembers.length;
  const safePage = pagination?.page ?? page;

  useEffect(() => {
    if (pagination && page > pagination.totalPages) {
      setPage(pagination.totalPages);
    }
  }, [pagination, page]);

  return (
    <ModuleGuard module={AppModule.TEAM}>
      <div className="space-y-3">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">Team Directory</h1>
            <p className="text-sm text-[var(--text-muted)] mt-0.5">
              Track daily engineering capacity, provision company roles, and manage organizational talent
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            {/* View Mode Toggle: List vs Grid */}
            <div className="flex items-center rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5">
              <button
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${viewMode === 'list'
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
                className={`flex items-center gap-1.5 rounded px-2.5 py-1 text-xs font-medium transition ${viewMode === 'grid'
                    ? 'bg-[var(--bg-active)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                title="Grid View"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Grid</span>
              </button>
            </div>

            {hasPermission(Permission.auth_manage_users) && (
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <UserPlus className="h-3.5 w-3.5" />
                <span>Add Member</span>
              </Button>
            )}
          </div>
        </div>

        {/* KPI Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Total Team
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-500/10 border border-brand-500/20 text-brand-400">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-1.5 text-xl font-bold text-[var(--text-primary)] font-mono tabular-nums">
                {summary.totalMembers}
              </div>
              <div className="mt-0.5 text-xs text-[var(--text-muted)]">Registered members</div>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Daily Capacity
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-1.5 text-xl font-bold text-emerald-400 font-mono tabular-nums">
                {summary.totalCapacityHours} <span className="text-sm font-sans font-normal text-[var(--text-muted)]">hrs/day</span>
              </div>
              <div className="mt-0.5 text-xs text-emerald-400">Engineering bandwidth</div>
            </div>

            <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-3 shadow-card">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Active Staff
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-sky-500/10 border border-sky-500/20 text-sky-400">
                  <UserCheck className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-1.5 text-xl font-bold text-sky-400 font-mono tabular-nums">
                {summary.byStatus?.ACTIVE ?? 0}
              </div>
              <div className="mt-0.5 text-xs text-sky-400">Available for assignment</div>
            </div>
          </div>
        )}

        {/* Filter and Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search by name, email, department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] pl-9 pr-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500 transition"
          >
            <option value="">All Roles</option>
            {roleOptions.map((r) => (
              <option key={r.code} value={r.code}>
                {r.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500 transition"
          >
            <option value="">All Statuses</option>
            {Object.values(MemberStatus).map((s) => (
              <option key={s} value={s}>
                {s.replaceAll('_', ' ')}
              </option>
            ))}
          </select>
        </div>

        {/* Members Directory: List View (Default) vs Grid View */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12 text-sm text-[var(--text-muted)]">
            <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-brand-400 border-t-transparent" />
            Loading team directory...
          </div>
        ) : paginatedMembers.length === 0 ? (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] py-16 text-center">
            <Users className="mx-auto mb-3 h-10 w-10 text-[var(--text-muted)]" />
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">No team members found</h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {search || roleFilter || statusFilter
                ? 'Try clearing the search or filters.'
                : 'Add your first developer using the button above.'}
            </p>
          </div>
        ) : viewMode === 'list' ? (
          /* ======================== PRODUCTION LIST VIEW ======================== */
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] overflow-hidden shadow-card">
            {/* Desktop Table View (>= sm) */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-3 py-3 font-medium w-14 whitespace-nowrap">Sl. No.</th>
                    <th className="px-4 py-3 font-medium">Developer / Member</th>
                    <th className="px-4 py-3 font-medium">Role & Seniority</th>
                    <th className="px-4 py-3 font-medium">Department</th>
                    <th className="px-4 py-3 font-medium">Daily Allocation</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    {canManageUsers && (
                      <th className="px-4 py-3 font-medium text-right">Action</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-muted)]">
                  {paginatedMembers.map((m, idx) => {
                    const isSelf = m.userId === user?.id || m.id === profile?.id;
                    const slNo = (safePage - 1) * pageSize + idx + 1;

                    return (
                      <tr
                        key={m.id}
                        className="hover:bg-[var(--bg-hover)] transition-colors duration-100 group"
                      >
                        <td className="px-3 py-3 font-mono text-xs text-[var(--text-muted)] whitespace-nowrap">
                          {slNo}
                        </td>
                        {/* Developer Column */}
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar name={m.fullName} color={m.avatarColor} size="sm" />
                            <div className="min-w-0">
                              <div className="font-medium text-[var(--text-primary)] text-sm group-hover:text-brand-400 transition-colors flex items-center gap-1.5">
                                <span className="truncate max-w-[180px]">{m.fullName}</span>
                                {isSelf && (
                                  <span className="rounded bg-brand-500/15 border border-brand-500/25 px-1.5 py-0.5 text-[9px] font-semibold text-brand-400 shrink-0">
                                    YOU
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-[var(--text-muted)] font-mono truncate max-w-[200px]">
                                {m.email}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Role & Seniority Column */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {(m.companyRole || m.systemRole) && (
                              <span className="rounded-md bg-brand-500/10 border border-brand-500/20 px-2 py-0.5 text-[10px] font-medium text-brand-400">
                                {roleMetaMap.get(m.companyRole)?.name ??
                                  (m.companyRole ? m.companyRole.replaceAll('_', ' ') : 'Member')}
                              </span>
                            )}
                            {m.systemRole && m.systemRole !== m.companyRole && (
                              <span className="rounded-md bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.5 text-[10px] font-medium text-violet-400">
                                {roleMetaMap.get(m.systemRole)?.name ?? m.systemRole.replaceAll('_', ' ')}
                              </span>
                            )}
                            <span className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                              {m.seniority}
                            </span>
                          </div>
                        </td>

                        {/* Department Column */}
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-[var(--text-secondary)]">
                          {m.department || <span className="text-[var(--text-muted)]">—</span>}
                        </td>

                        {/* Daily Capacity Column */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="w-28 space-y-1">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-[var(--text-muted)] font-mono">{m.dailyCapacityHours}h/day</span>
                              <span className="font-semibold text-emerald-400">
                                {Math.round((m.dailyCapacityHours / 8) * 100)}%
                              </span>
                            </div>
                            <div className="h-1 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-emerald-500"
                                style={{ width: `${Math.min(100, (m.dailyCapacityHours / 8) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* Status Column */}
                        <td className="px-4 py-3 whitespace-nowrap">
                          <Badge label={m.status} showDot />
                        </td>

                        {/* Action Column */}
                        {canManageUsers && (
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setEditingMember(m)}
                                title="Edit member details"
                                className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-brand-400 hover:bg-brand-500/10 border border-transparent hover:border-brand-500/20 transition"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>

                              {isSelf ? (
                                <span
                                  title="You cannot delete your own account"
                                  className="rounded-md p-1.5 text-[var(--text-muted)] opacity-30 cursor-not-allowed"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </span>
                              ) : (
                                <button
                                  onClick={() => setDeletingMember(m)}
                                  title="Delete team member"
                                  className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile List View (< sm) */}
            <div className="divide-y divide-[var(--border-muted)] sm:hidden">
              {paginatedMembers.map((m) => {
                const isSelf = m.userId === user?.id || m.id === profile?.id;

                return (
                  <div key={m.id} className="p-3.5 space-y-2 hover:bg-[var(--bg-hover)] transition">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={m.fullName} color={m.avatarColor} size="sm" />
                        <div className="min-w-0">
                          <div className="font-medium text-[var(--text-primary)] text-xs truncate flex items-center gap-1.5">
                            <span>{m.fullName}</span>
                            {isSelf && (
                              <span className="rounded bg-[var(--brand-muted)] border border-[var(--brand-border)] text-[9px] font-semibold text-brand-400 px-1">
                                YOU
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)] font-mono truncate">{m.email}</div>
                        </div>
                      </div>
                      <Badge label={m.status} showDot />
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="rounded-md bg-[var(--brand-muted)] border border-[var(--brand-border)] px-2 py-0.5 text-[10px] font-medium text-brand-400">
                          {roleMetaMap.get(m.companyRole)?.name ??
                            (m.companyRole ? m.companyRole.replaceAll('_', ' ') : 'Member')}
                        </span>
                        {m.systemRole && m.systemRole !== m.companyRole && (
                          <span className="rounded-md bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.5 text-[10px] font-medium text-violet-400">
                            {roleMetaMap.get(m.systemRole)?.name ?? m.systemRole}
                          </span>
                        )}
                      </div>
                      <span className="text-[var(--text-muted)] font-mono text-[10px]">
                        {m.dailyCapacityHours}h/day ({m.seniority})
                      </span>
                    </div>

                    {canManageUsers && (
                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-muted)]">
                        <button
                          onClick={() => setEditingMember(m)}
                          className="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border)] transition"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        {!isSelf && (
                          <button
                            onClick={() => setDeletingMember(m)}
                            className="flex items-center gap-1 rounded-md px-2.5 py-1 text-xs text-red-400 hover:bg-red-500/10 border border-red-500/20 transition"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* ======================== GRID VIEW ======================== */
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {paginatedMembers.map((m) => {
              const isSelf = m.userId === user?.id || m.id === profile?.id;

              return (
                <GlassCard key={m.id} hoverEffect className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={m.fullName} color={m.avatarColor} size="md" />
                        <div className="min-w-0">
                          <h3 className="font-semibold text-[var(--text-primary)] text-sm truncate flex items-center gap-1.5">
                            <span>{m.fullName}</span>
                            {isSelf && (
                              <span className="rounded bg-[var(--brand-muted)] border border-[var(--brand-border)] text-[9px] font-semibold text-brand-400 px-1">
                                YOU
                              </span>
                            )}
                          </h3>
                          <div className="text-xs text-[var(--text-muted)] truncate font-mono">{m.email}</div>
                        </div>
                      </div>
                      <Badge label={m.status} showDot />
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="rounded-md bg-[var(--brand-muted)] border border-[var(--brand-border)] px-2 py-0.5 text-[10px] font-medium text-brand-400">
                        {roleMetaMap.get(m.companyRole)?.name ??
                          (m.companyRole ? m.companyRole.replaceAll('_', ' ') : 'Member')}
                      </span>
                      {m.systemRole && m.systemRole !== m.companyRole && (
                        <span className="rounded-md bg-violet-500/10 border border-violet-500/20 px-1.5 py-0.5 text-[10px] font-medium text-violet-400">
                          {roleMetaMap.get(m.systemRole)?.name ?? m.systemRole}
                        </span>
                      )}
                      <span className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] text-[var(--text-secondary)]">
                        {m.seniority}
                      </span>
                      {m.department && (
                        <span className="rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">
                          {m.department}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 rounded-md bg-[var(--bg-elevated)] border border-[var(--border)] p-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--text-muted)]">Daily Allocation</span>
                        <span className="font-mono font-semibold text-[var(--text-primary)]">{m.dailyCapacityHours}h / day</span>
                      </div>
                      <div className="mt-1.5 h-1 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-brand-500"
                          style={{ width: `${Math.min(100, (m.dailyCapacityHours / 8) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {canManageUsers && (
                    <div className="mt-3 pt-3 border-t border-[var(--border-muted)] flex items-center justify-end gap-2">
                      <button
                        onClick={() => setEditingMember(m)}
                        className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border)] transition"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit</span>
                      </button>

                      {isSelf ? (
                        <span
                          title="You cannot delete your own account"
                          className="rounded-md p-1.5 text-[var(--text-muted)] opacity-30 cursor-not-allowed"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </span>
                      ) : (
                        <button
                          onClick={() => setDeletingMember(m)}
                          className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs text-red-400 hover:bg-red-500/10 border border-red-500/20 transition"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  )}
                </GlassCard>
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
            itemLabel="members"
          />
        )}

        {/* Add Member Modal */}
        <AddMemberModal open={modalOpen} onClose={() => setModalOpen(false)} />

        {/* Edit Member Modal */}
        <EditMemberModal
          member={editingMember}
          open={Boolean(editingMember)}
          onClose={() => setEditingMember(null)}
        />

        {/* Delete Confirmation Modal */}
        <Modal
          open={Boolean(deletingMember)}
          onClose={() => setDeletingMember(null)}
          title="Delete Team Member"
          maxWidth="max-w-md"
        >
          {deletingMember && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-lg border border-red-500/25 bg-red-500/10 p-3.5 text-xs">
                <AlertTriangle className="h-5 w-5 shrink-0 text-red-400 mt-0.5" />
                <div>
                  <div className="font-semibold text-red-400">Permanent Action Warning</div>
                  <div className="mt-1 text-[var(--text-secondary)] leading-relaxed">
                    Are you sure you want to delete <span className="font-semibold text-[var(--text-primary)]">{deletingMember.fullName}</span> ({deletingMember.email})?
                  </div>
                  <div className="mt-2 text-[var(--text-muted)] text-[11px] leading-relaxed">
                    This will permanently remove their credentials and revoke access. Any active projects or tasks will be reassigned to your account.
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setDeletingMember(null)}
                  disabled={deleteMember.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  loading={deleteMember.isPending}
                  onClick={async () => {
                    try {
                      await deleteMember.mutateAsync(deletingMember.id);
                      toast.success(`Deleted ${deletingMember.fullName}`);
                      setDeletingMember(null);
                    } catch (err: unknown) {
                      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
                        ?.error?.message;
                      toast.error(msg ?? 'Failed to delete member');
                    }
                  }}
                >
                  Delete Member
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </ModuleGuard>
  );
}
