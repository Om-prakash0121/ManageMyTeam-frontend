'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  ALL_APP_MODULES,
  AppModule,
  DEFAULT_CUSTOM_ROLE_PERMISSIONS,
  Permission,
  ROLE_PERMISSIONS,
  SystemRole,
  type RoleDefinitionDto,
  type RoleModulePermissionDto,
} from '@/contracts';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  Info,
  Lock,
  Orbit,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Shield,
  ShieldCheck,
  Trash2,
  Users,
  UsersRound,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import {
  useCreateRole,
  useDeleteRole,
  usePaginatedRoles,
  useResetRoleMatrix,
  useRoleMatrix,
  useUpdateRole,
  useUpdateRoleMatrix,
} from '../../shared/api/queries';
import { ModuleGuard } from '../../shared/components/layout/module-guard';
import { Button } from '../../shared/components/ui/button';
import { GlassCard } from '../../shared/components/ui/glass-card';
import { Input } from '../../shared/components/ui/input';
import { Modal } from '../../shared/components/ui/modal';

const MODULE_ICONS: Record<string, React.ElementType> = {
  Activity,
  Orbit,
  FolderKanban,
  Users,
  UsersRound,
  CheckSquare,
  BarChart3,
  Shield,
  ShieldCheck,
};

const COLOR_SWATCHES = [
  '#5b6cf6',
  '#a855f7',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#14b8a6',
  '#64748b',
];

const ALL_PERMISSION_ITEMS: Array<{ key: Permission; label: string }> = [
  { key: Permission.team_read, label: 'View Team Directory' },
  { key: Permission.team_write, label: 'Edit Team Members' },
  { key: Permission.auth_manage_users, label: 'Provision & Delete Users' },
  { key: Permission.project_read, label: 'View Projects' },
  { key: Permission.project_write, label: 'Create & Edit Projects' },
  { key: Permission.project_manage, label: 'Manage Project Teams' },
  { key: Permission.task_read, label: 'View Tasks' },
  { key: Permission.task_write, label: 'Create Tasks' },
  { key: Permission.task_assign, label: 'Assign Tasks Across Projects' },
  { key: Permission.task_update_own, label: 'Update Own Task Status' },
  { key: Permission.task_manage, label: 'Manage Any Task' },
  { key: Permission.standup_write, label: 'Log Standups' },
  { key: Permission.analytics_read, label: 'View Analytics' },
  { key: Permission.audit_read, label: 'View Audit Trail' },
  { key: Permission.role_manage, label: 'Manage Roles & Permissions' },
];

const PAGE_LIMIT = 8;

function slugifyRoleCode(name: string): string {
  return name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
}

interface ManageRolesViewProps {
  currentPage?: number;
  basePath?: string;
}

export function ManageRolesView({
  currentPage = 1,
  basePath = '/role-assign',
}: ManageRolesViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const safePage = Number.isFinite(currentPage) && currentPage >= 1 ? Math.floor(currentPage) : 1;

  const initialTab = searchParams.get('tab') === 'access' ? 'access' : 'roles';
  const [activeTab, setActiveTab] = useState<'roles' | 'access'>(initialTab);
  const [roleSearch, setRoleSearch] = useState('');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'access' || tabParam === 'roles') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const { data: pagedRolesData, isLoading: rolesLoading } = usePaginatedRoles(
    safePage,
    PAGE_LIMIT,
    roleSearch,
  );
  const { data: matrixData, isLoading: matrixLoading, refetch } = useRoleMatrix(
    safePage,
    PAGE_LIMIT,
  );

  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const deleteRole = useDeleteRole();
  const updateMatrix = useUpdateRoleMatrix();
  const resetMatrix = useResetRoleMatrix();

  const [localPermissions, setLocalPermissions] = useState<Record<string, boolean>>({});
  const [hasChanges, setHasChanges] = useState(false);
  const [activeMobileRole, setActiveMobileRole] = useState<string>(SystemRole.ADMIN);
  const [feedbackMessage, setFeedbackMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Add/Edit Role Modal state
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleDefinitionDto | null>(null);
  const [deletingRole, setDeletingRole] = useState<RoleDefinitionDto | null>(null);

  const [roleName, setRoleName] = useState('');
  const [roleCode, setRoleCode] = useState('');
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [roleDesc, setRoleDesc] = useState('');
  const [roleColor, setRoleColor] = useState('#5b6cf6');
  const [rolePerms, setRolePerms] = useState<Permission[]>([...DEFAULT_CUSTOM_ROLE_PERMISSIONS]);
  const [roleModules, setRoleModules] = useState<AppModule[]>([
    AppModule.GALAXY,
    AppModule.PROJECTS,
    AppModule.TASKS,
  ]);

  useEffect(() => {
    if (matrixData?.permissions) {
      const stateMap: Record<string, boolean> = {};
      for (const p of matrixData.permissions) {
        stateMap[`${p.role}:${p.moduleKey}`] = p.isEnabled;
      }
      setLocalPermissions(stateMap);
      setHasChanges(false);
    }
  }, [matrixData]);

  const rolesList = useMemo<RoleDefinitionDto[]>(() => {
    return pagedRolesData?.items ?? [];
  }, [pagedRolesData?.items]);

  const matrixRoles = useMemo<RoleDefinitionDto[]>(() => {
    return matrixData?.roleDetails ?? [];
  }, [matrixData?.roleDetails]);

  const matrixRoleCodes = useMemo(() => {
    if (matrixRoles.length > 0) return matrixRoles.map((r) => r.code);
    return matrixData?.roles ?? Object.values(SystemRole);
  }, [matrixRoles, matrixData?.roles]);

  useEffect(() => {
    if (matrixRoleCodes.length > 0 && !matrixRoleCodes.includes(activeMobileRole)) {
      setActiveMobileRole(matrixRoleCodes[0]!);
    }
  }, [matrixRoleCodes, activeMobileRole]);

  const activePagination =
    activeTab === 'roles' ? pagedRolesData?.pagination : matrixData?.pagination;

  const roleMap = useMemo(() => new Map(matrixRoles.map((r) => [r.code, r])), [matrixRoles]);
  const modules = useMemo(() => ALL_APP_MODULES, []);
  const isLoading = rolesLoading || matrixLoading;

  const getPageHref = (pageNum: number, tabOverride?: 'roles' | 'access') => {
    const targetTab = tabOverride ?? activeTab;
    const path = pageNum <= 1 ? basePath : `${basePath}/page/${pageNum}`;
    return targetTab === 'access' ? `${path}?tab=access` : path;
  };

  const handleTabChange = (nextTab: 'roles' | 'access') => {
    setActiveTab(nextTab);
    router.replace(getPageHref(safePage, nextTab));
  };

  const handleSearchChange = (value: string) => {
    setRoleSearch(value);
    if (safePage !== 1) {
      router.replace(getPageHref(1, 'roles'));
    }
  };

  const openCreateRoleModal = () => {
    setEditingRole(null);
    setRoleName('');
    setRoleCode('');
    setCodeManuallyEdited(false);
    setRoleDesc('');
    setRoleColor('#5b6cf6');
    setRolePerms([...DEFAULT_CUSTOM_ROLE_PERMISSIONS]);
    setRoleModules([AppModule.GALAXY, AppModule.PROJECTS, AppModule.TASKS]);
    setRoleModalOpen(true);
  };

  const openEditRoleModal = (role: RoleDefinitionDto) => {
    setEditingRole(role);
    setRoleName(role.name);
    setRoleCode(role.code);
    setCodeManuallyEdited(true);
    setRoleDesc(role.description ?? '');
    setRoleColor(role.color || '#5b6cf6');
    setRolePerms([...role.permissions]);
    setRoleModalOpen(true);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingRole) {
        await updateRole.mutateAsync({
          id: editingRole.id,
          data: {
            name: roleName.trim(),
            ...(editingRole.isLocked ? {} : { code: roleCode.trim() }),
            description: roleDesc.trim() || null,
            color: roleColor,
            permissions: editingRole.isLocked ? undefined : rolePerms,
          },
        });
        toast.success(`Role "${roleName}" updated`);
      } else {
        await createRole.mutateAsync({
          name: roleName.trim(),
          code: roleCode.trim() || undefined,
          description: roleDesc.trim() || null,
          color: roleColor,
          permissions: rolePerms,
          allowedModules: roleModules,
        });
        toast.success(`Role "${roleName}" created`);
      }
      setRoleModalOpen(false);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to save role');
    }
  };

  const handleConfirmDeleteRole = async () => {
    if (!deletingRole) return;
    try {
      await deleteRole.mutateAsync(deletingRole.id);
      toast.success(`Deleted role "${deletingRole.name}"`);
      setDeletingRole(null);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Failed to delete role');
    }
  };

  const handleToggle = (role: string, moduleKey: AppModule) => {
    if (role === SystemRole.SUPER_ADMIN) return;
    const key = `${role}:${moduleKey}`;
    setLocalPermissions((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      setHasChanges(true);
      return updated;
    });
  };

  const handleSetRoleAll = (role: string, isEnabled: boolean) => {
    if (role === SystemRole.SUPER_ADMIN) return;
    setLocalPermissions((prev) => {
      const updated = { ...prev };
      for (const mod of modules) {
        updated[`${role}:${mod.key}`] = isEnabled;
      }
      setHasChanges(true);
      return updated;
    });
  };

  const handleSaveMatrix = async () => {
    const permissionsPayload: RoleModulePermissionDto[] = [];
    for (const role of matrixRoleCodes) {
      for (const mod of modules) {
        const key = `${role}:${mod.key}`;
        const isEnabled = role === SystemRole.SUPER_ADMIN ? true : Boolean(localPermissions[key]);
        permissionsPayload.push({ role, moduleKey: mod.key, isEnabled });
      }
    }

    try {
      await updateMatrix.mutateAsync({ permissions: permissionsPayload });
      setHasChanges(false);
      setFeedbackMessage({
        type: 'success',
        text: 'Access permissions saved and applied across navigation and API guards.',
      });
      setTimeout(() => setFeedbackMessage(null), 5000);
    } catch {
      setFeedbackMessage({
        type: 'error',
        text: 'Failed to update permissions. Please try again.',
      });
    }
  };

  const handleResetDefaults = async () => {
    if (!window.confirm('Reset default system role module permissions to factory defaults?')) {
      return;
    }

    try {
      await resetMatrix.mutateAsync();
      await refetch();
      setHasChanges(false);
      setFeedbackMessage({
        type: 'success',
        text: 'Permissions reset to factory defaults.',
      });
      setTimeout(() => setFeedbackMessage(null), 5000);
    } catch {
      setFeedbackMessage({
        type: 'error',
        text: 'Failed to reset permissions.',
      });
    }
  };

  const applyPermissionPreset = (presetRole: SystemRole) => {
    const preset = ROLE_PERMISSIONS[presetRole] ?? DEFAULT_CUSTOM_ROLE_PERMISSIONS;
    setRolePerms([...preset]);
  };

  const totalCount = activePagination?.total ?? rolesList.length;
  const startItem =
    totalCount === 0
      ? 0
      : ((activePagination?.page ?? safePage) - 1) * (activePagination?.limit ?? PAGE_LIMIT) + 1;
  const endItem = Math.min(
    totalCount,
    (activePagination?.page ?? safePage) * (activePagination?.limit ?? PAGE_LIMIT),
  );
  const totalPages = activePagination?.totalPages ?? 1;
  const currentPageNum = activePagination?.page ?? safePage;

  return (
    <ModuleGuard module={AppModule.ROLE_ASSIGN}>
      <div className="space-y-4">
        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
                Manage Roles
              </h1>
              {hasChanges && (
                <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
                  Unsaved Changes
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-[var(--text-muted)] max-w-2xl">
              Add, update, or remove company roles stored in the database and manage module access per role.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
            {/* Segmented Toggle: Add & Manage Roles vs Manage Role Access */}
            <div className="flex items-center rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] p-0.5">
              <button
                type="button"
                onClick={() => handleTabChange('roles')}
                className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${
                  activeTab === 'roles'
                    ? 'bg-[var(--bg-active)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Add &amp; Manage Roles ({pagedRolesData?.pagination.total ?? rolesList.length})</span>
              </button>
              <button
                type="button"
                onClick={() => handleTabChange('access')}
                className={`flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${
                  activeTab === 'access'
                    ? 'bg-[var(--bg-active)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Manage Role Access</span>
                {hasChanges && (
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" title="Unsaved changes" />
                )}
              </button>
            </div>

            {activeTab === 'roles' ? (
              <Button size="sm" variant="primary" onClick={openCreateRoleModal}>
                <Plus className="h-3.5 w-3.5" />
                <span>Add Role</span>
              </Button>
            ) : (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleResetDefaults}
                  loading={resetMatrix.isPending}
                  disabled={isLoading || updateMatrix.isPending}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset Defaults</span>
                </Button>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleSaveMatrix}
                  loading={updateMatrix.isPending}
                  disabled={isLoading || !hasChanges}
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>Save Access</span>
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Feedback Alert */}
        {feedbackMessage && (
          <div
            className={`flex items-center gap-2.5 rounded-md px-3.5 py-2.5 text-xs sm:text-sm font-medium ${
              feedbackMessage.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                : 'bg-red-500/10 text-red-400 border border-red-500/20'
            }`}
          >
            {feedbackMessage.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedbackMessage.text}</span>
          </div>
        )}

        {/* Section 1: Company & System Roles Directory (DB Table) */}
        {activeTab === 'roles' && (
          <GlassCard noPadding className="overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-[var(--border)] px-4 py-3 bg-[var(--bg-surface)]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-brand-400" />
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Company Roles Directory ({totalCount})
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    All roles below are stored in `sys_roles` and available across Team Directory and Access Control.
                  </p>
                </div>
              </div>

              <input
                type="text"
                placeholder="Filter roles..."
                value={roleSearch}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full sm:w-56 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
              />
            </div>

            {rolesLoading ? (
              <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                Loading roles from database...
              </div>
            ) : rolesList.length === 0 ? (
              <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                {roleSearch ? 'No roles match your search query.' : 'No roles found.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                    <tr>
                      <th className="px-4 py-2.5">Role</th>
                      <th className="px-4 py-2.5">Code</th>
                      <th className="px-4 py-2.5">Description</th>
                      <th className="px-4 py-2.5">Members</th>
                      <th className="px-4 py-2.5">Capabilities</th>
                      <th className="px-4 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-muted)]">
                    {rolesList.map((role) => (
                      <tr key={role.id} className="hover:bg-[var(--bg-hover)] transition-colors">
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: role.color }}
                            />
                            <span className="font-semibold text-[var(--text-primary)] text-xs">
                              {role.name}
                            </span>
                            {role.isLocked && (
                              <span className="inline-flex items-center gap-1 rounded bg-purple-500/10 border border-purple-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-purple-400">
                                <Lock className="h-2.5 w-2.5" />
                                LOCKED
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap font-mono text-[11px] text-brand-400">
                          {role.code}
                        </td>
                        <td className="px-4 py-2.5 text-[var(--text-secondary)] max-w-xs truncate">
                          {role.description || <span className="text-[var(--text-muted)]">—</span>}
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]">
                            <Users className="h-3 w-3 text-[var(--text-muted)]" />
                            {role.memberCount}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap font-mono text-[11px] text-[var(--text-muted)]">
                          {role.permissions.length} perms
                        </td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditRoleModal(role)}
                              title="Edit role"
                              className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-brand-500/10 hover:text-brand-400 transition"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            {role.isLocked ? (
                              <span
                                title="Super Admin role is protected"
                                className="rounded-md p-1.5 text-[var(--text-muted)] opacity-30 cursor-not-allowed"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDeletingRole(role)}
                                title="Delete role"
                                className="rounded-md p-1.5 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-400 transition"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </GlassCard>
        )}

        {/* Section 2: Module Access Matrix */}
        {activeTab === 'access' && (
          <div className="space-y-4">
            {/* Role Safeguard Callout */}
            <div className="flex items-start gap-2.5 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-muted)] px-3.5 py-3 text-xs">
              <Info className="h-4 w-4 shrink-0 text-brand-400 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-[var(--text-primary)]">
                  Module Access Matrix — Super Admin Control
                </p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Showing roles {startItem}–{endItem} of {totalCount}. Toggle module visibility per role and click{' '}
                  <strong>Save Access</strong> to apply changes immediately.{' '}
                  <span className="font-mono text-purple-400">SUPER_ADMIN</span> always retains full access.
                </p>
              </div>
            </div>

            {isLoading ? (
              <GlassCard className="py-16 text-center">
                <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-brand-400 border-t-transparent mb-2" />
                <p className="text-xs text-[var(--text-muted)]">Loading access matrix...</p>
              </GlassCard>
            ) : (
              <>
                {/* Desktop / Tablet Matrix Table with sticky first column */}
                <div className="hidden md:block">
                  <GlassCard noPadding className="overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[var(--border)] bg-[var(--bg-elevated)] text-[10px] font-medium text-[var(--text-muted)] uppercase tracking-wider">
                            <th className="sticky left-0 z-10 bg-[var(--bg-elevated)] py-3 px-4 min-w-[230px] border-r border-[var(--border)]">
                              System Module
                            </th>
                            {matrixRoleCodes.map((roleCodeItem) => {
                              const roleInfo = roleMap.get(roleCodeItem);
                              const isSuperAdmin = roleCodeItem === SystemRole.SUPER_ADMIN;
                              const color = roleInfo?.color ?? '#5b6cf6';
                              return (
                                <th key={roleCodeItem} className="py-3 px-3 min-w-[125px] text-center">
                                  <div className="flex flex-col items-center gap-1.5">
                                    <span
                                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-semibold border tracking-wide"
                                      style={{
                                        borderColor: `${color}40`,
                                        backgroundColor: `${color}15`,
                                        color,
                                      }}
                                      title={roleInfo?.name ?? roleCodeItem}
                                    >
                                      {roleInfo?.name ?? roleCodeItem}
                                    </span>
                                    <span className="font-mono text-[9px] text-[var(--text-muted)] normal-case">
                                      {roleCodeItem}
                                    </span>
                                    {!isSuperAdmin && (
                                      <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)] font-normal normal-case">
                                        <button
                                          type="button"
                                          onClick={() => handleSetRoleAll(roleCodeItem, true)}
                                          className="hover:text-brand-400 transition"
                                        >
                                          All
                                        </button>
                                        <span>/</span>
                                        <button
                                          type="button"
                                          onClick={() => handleSetRoleAll(roleCodeItem, false)}
                                          className="hover:text-red-400 transition"
                                        >
                                          None
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </th>
                              );
                            })}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-muted)] text-xs">
                          {modules.map((mod) => {
                            const Icon = MODULE_ICONS[mod.icon] ?? Shield;
                            return (
                              <tr
                                key={mod.key}
                                className="group transition-colors hover:bg-[var(--bg-hover)]"
                              >
                                <td className="sticky left-0 z-10 bg-[var(--bg-surface)] group-hover:bg-[var(--bg-hover)] py-3 px-4 border-r border-[var(--border)] transition-colors">
                                  <div className="flex items-start gap-2.5">
                                    <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md bg-[var(--brand-muted)] text-brand-400 border border-[var(--brand-border)] shrink-0">
                                      <Icon className="h-3.5 w-3.5" />
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-medium text-[var(--text-primary)]">
                                          {mod.label}
                                        </span>
                                        <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                          {mod.path}
                                        </span>
                                      </div>
                                      <p className="text-[11px] text-[var(--text-muted)] leading-snug mt-0.5 max-w-[200px]">
                                        {mod.description}
                                      </p>
                                    </div>
                                  </div>
                                </td>

                                {matrixRoleCodes.map((roleCodeItem) => {
                                  const isSuperAdmin = roleCodeItem === SystemRole.SUPER_ADMIN;
                                  const enabled = isSuperAdmin
                                    ? true
                                    : Boolean(localPermissions[`${roleCodeItem}:${mod.key}`]);

                                  return (
                                    <td key={roleCodeItem} className="py-3 px-3 text-center align-middle">
                                      {isSuperAdmin ? (
                                        <div className="inline-flex items-center justify-center gap-1 rounded-md bg-purple-500/10 px-2 py-1 text-[11px] font-medium text-purple-400 border border-purple-500/20">
                                          <Lock className="h-3 w-3" />
                                          <span>Always</span>
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => handleToggle(roleCodeItem, mod.key)}
                                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
                                            enabled ? 'bg-brand-500' : 'bg-[var(--bg-active)]'
                                          }`}
                                          role="switch"
                                          aria-checked={enabled}
                                          title={`${enabled ? 'Enabled' : 'Disabled'} for ${roleCodeItem}`}
                                        >
                                          <span
                                            className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                              enabled ? 'translate-x-4' : 'translate-x-0'
                                            }`}
                                          />
                                        </button>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </GlassCard>
                </div>

                {/* Mobile Card View */}
                <div className="md:hidden space-y-3">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                    {matrixRoleCodes.map((roleCodeItem) => {
                      const active = activeMobileRole === roleCodeItem;
                      const roleInfo = roleMap.get(roleCodeItem);
                      return (
                        <button
                          key={roleCodeItem}
                          type="button"
                          onClick={() => setActiveMobileRole(roleCodeItem)}
                          className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition border ${
                            active
                              ? 'border-[var(--brand-border)] bg-[var(--brand-muted)] text-brand-400'
                              : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {roleInfo?.name ?? roleCodeItem}
                        </button>
                      );
                    })}
                  </div>

                  {activeMobileRole !== SystemRole.SUPER_ADMIN && (
                    <div className="flex items-center justify-between px-1 text-xs text-[var(--text-muted)]">
                      <span>
                        Modules for <strong className="text-[var(--text-primary)]">{activeMobileRole}</strong>:
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSetRoleAll(activeMobileRole, true)}
                          className="text-xs text-brand-400 hover:underline"
                        >
                          Enable All
                        </button>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={() => handleSetRoleAll(activeMobileRole, false)}
                          className="text-xs text-red-400 hover:underline"
                        >
                          Disable All
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    {modules.map((mod) => {
                      const Icon = MODULE_ICONS[mod.icon] ?? Shield;
                      const isSuperAdmin = activeMobileRole === SystemRole.SUPER_ADMIN;
                      const enabled = isSuperAdmin
                        ? true
                        : Boolean(localPermissions[`${activeMobileRole}:${mod.key}`]);

                      return (
                        <GlassCard key={mod.key} className="flex items-center justify-between gap-3">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md bg-[var(--brand-muted)] text-brand-400 border border-[var(--brand-border)] shrink-0">
                              <Icon className="h-3.5 w-3.5" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-medium text-[var(--text-primary)] text-xs">
                                  {mod.label}
                                </span>
                                <span className="font-mono text-[9px] text-[var(--text-muted)]">
                                  {mod.path}
                                </span>
                              </div>
                              <p className="text-[10px] text-[var(--text-muted)] truncate mt-0.5">
                                {mod.description}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {isSuperAdmin ? (
                              <div className="inline-flex items-center gap-1 rounded-md bg-purple-500/10 px-2 py-1 text-[10px] font-medium text-purple-400 border border-purple-500/20">
                                <Lock className="h-3 w-3" />
                                <span>Locked</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleToggle(activeMobileRole, mod.key)}
                                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                                  enabled ? 'bg-brand-500' : 'bg-[var(--bg-active)]'
                                }`}
                                role="switch"
                                aria-checked={enabled}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                    enabled ? 'translate-x-4' : 'translate-x-0'
                                  }`}
                                />
                              </button>
                            )}
                          </div>
                        </GlassCard>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* Path-Based Pagination Bar (/role-assign/page/2 etc.) */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs">
          <div className="text-[var(--text-muted)]">
            Showing <span className="font-mono font-medium text-[var(--text-primary)]">{startItem}</span>–
            <span className="font-mono font-medium text-[var(--text-primary)]">{endItem}</span> of{' '}
            <span className="font-mono font-medium text-[var(--text-primary)]">{totalCount}</span> roles
            <span className="ml-2 font-mono text-[11px] text-[var(--text-muted)]">
              (Page {currentPageNum} of {totalPages})
            </span>
          </div>

          <div className="flex items-center gap-1">
            {currentPageNum > 1 ? (
              <Link
                href={getPageHref(currentPageNum - 1)}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] opacity-45 cursor-not-allowed">
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </span>
            )}

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
              const isActive = pageNum === currentPageNum;
              return (
                <Link
                  key={pageNum}
                  href={getPageHref(pageNum)}
                  className={`inline-flex h-7 min-w-[28px] items-center justify-center rounded-md border px-2 font-mono text-xs font-medium transition ${
                    isActive
                      ? 'border-brand-500 bg-brand-500 text-white'
                      : 'border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {pageNum}
                </Link>
              );
            })}

            {currentPageNum < totalPages ? (
              <Link
                href={getPageHref(currentPageNum + 1)}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] opacity-45 cursor-not-allowed">
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
        </div>

        {/* Add / Edit Role Modal */}
        <Modal
          open={roleModalOpen}
          onClose={() => setRoleModalOpen(false)}
          title={editingRole ? `Edit Role: ${editingRole.name}` : 'Create New Company Role'}
          maxWidth="max-w-xl"
        >
          <form onSubmit={handleSaveRole} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Role Name"
                placeholder="e.g. Cloud Architect"
                value={roleName}
                onChange={(e) => {
                  const val = e.target.value;
                  setRoleName(val);
                  if (!editingRole && !codeManuallyEdited) {
                    setRoleCode(slugifyRoleCode(val));
                  }
                }}
                required
              />

              <Input
                label="Role Code"
                placeholder="CLOUD_ARCHITECT"
                value={roleCode}
                disabled={Boolean(editingRole?.isLocked)}
                onChange={(e) => {
                  setCodeManuallyEdited(true);
                  setRoleCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'));
                }}
                hint={editingRole?.isLocked ? 'Protected system code' : 'Unique uppercase identifier'}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Description
              </label>
              <input
                type="text"
                placeholder="Role responsibilities and scope..."
                value={roleDesc}
                onChange={(e) => setRoleDesc(e.target.value)}
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-brand-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                Badge Color
              </label>
              <div className="flex flex-wrap gap-2">
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setRoleColor(c)}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      roleColor === c ? 'scale-110 border-[var(--text-primary)]' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {/* API Capabilities */}
            {!editingRole?.isLocked && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Action Permissions ({rolePerms.length})
                  </span>
                  <div className="flex flex-wrap items-center gap-1 text-[10px]">
                    <span className="text-[var(--text-muted)] mr-1">Preset:</span>
                    {(
                      [
                        { label: 'Viewer', role: SystemRole.VIEWER },
                        { label: 'Developer', role: SystemRole.DEVELOPER },
                        { label: 'Tech Lead', role: SystemRole.TECH_LEAD },
                        { label: 'Manager', role: SystemRole.MANAGER },
                        { label: 'Admin', role: SystemRole.ADMIN },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.role}
                        type="button"
                        onClick={() => applyPermissionPreset(p.role)}
                        className="rounded border border-[var(--border)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[var(--text-secondary)] hover:border-brand-400 hover:text-brand-400 transition"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                  {ALL_PERMISSION_ITEMS.map((item) => {
                    const checked = rolePerms.includes(item.key);
                    return (
                      <label
                        key={item.key}
                        className="flex items-center gap-2 rounded px-2 py-1 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] cursor-pointer select-none"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setRolePerms((prev) => [...prev, item.key]);
                            } else {
                              setRolePerms((prev) => prev.filter((p) => p !== item.key));
                            }
                          }}
                          className="rounded border-[var(--border)] text-brand-500"
                        />
                        <span className="truncate">{item.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Initial Module Access (on Create) */}
            {!editingRole && (
              <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] p-3 space-y-2">
                <span className="text-xs font-semibold text-[var(--text-primary)] block">
                  Initial Module Access
                </span>
                <div className="flex flex-wrap gap-2">
                  {modules.map((m) => {
                    const checked = roleModules.includes(m.key);
                    return (
                      <label
                        key={m.key}
                        className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs cursor-pointer select-none transition ${
                          checked
                            ? 'border-[var(--brand-border)] bg-[var(--brand-muted)] text-brand-400'
                            : 'border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setRoleModules((prev) => [...prev, m.key]);
                            } else {
                              setRoleModules((prev) => prev.filter((k) => k !== m.key));
                            }
                          }}
                          className="rounded border-[var(--border)] text-brand-500"
                        />
                        <span>{m.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
              <Button type="button" variant="secondary" onClick={() => setRoleModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={createRole.isPending || updateRole.isPending}>
                {editingRole ? 'Update Role' : 'Create Role'}
              </Button>
            </div>
          </form>
        </Modal>

        {/* Delete Role Confirmation Modal */}
        <Modal
          open={Boolean(deletingRole)}
          onClose={() => setDeletingRole(null)}
          title="Delete Role"
          maxWidth="max-w-md"
        >
          {deletingRole && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-lg border border-red-500/25 bg-red-500/10 p-3.5 text-xs">
                <AlertTriangle className="h-5 w-5 shrink-0 text-red-400 mt-0.5" />
                <div>
                  <div className="font-semibold text-red-400">Confirm Role Deletion</div>
                  <div className="mt-1 text-[var(--text-secondary)] leading-relaxed">
                    Delete role{' '}
                    <span className="font-semibold text-[var(--text-primary)]">{deletingRole.name}</span>{' '}
                    (<span className="font-mono">{deletingRole.code}</span>)?
                  </div>
                  {deletingRole.memberCount > 0 && (
                    <div className="mt-2 text-amber-400 font-medium">
                      Warning: {deletingRole.memberCount} team member(s) currently hold this role. Reassign them before deleting.
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setDeletingRole(null)}
                  disabled={deleteRole.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  loading={deleteRole.isPending}
                  onClick={handleConfirmDeleteRole}
                >
                  Delete Role
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </ModuleGuard>
  );
}
