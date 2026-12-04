'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AnalyticsOverviewDto,
  AssignProjectManagerRequest,
  AssignProjectMemberRequest,
  AuthTokens,
  AuthUser,
  BatchAssignProjectMembersRequest,
  BatchCreateTasksRequest,
  BootstrapAdminRequest,
  CreateProjectRequest,
  CreateRoleRequest,
  CreateStandupRequest,
  CreateTaskRequest,
  DailySnapshotDto,
  ForgotPasswordCheckEmailRequest,
  ForgotPasswordCheckEmailResponse,
  ForgotPasswordResetRequest,
  ForgotPasswordResetResponse,
  ForgotPasswordSendOtpRequest,
  ForgotPasswordSendOtpResponse,
  ForgotPasswordVerifyOtpRequest,
  ForgotPasswordVerifyOtpResponse,
  LoginRequest,
  MemberScoreDto,
  MyPermissionsResponse,
  NotificationDto,
  PaginatedPageResponse,
  PaginatedResponse,
  PaginatedRolesResponseDto,
  ProjectDocumentDto,
  ProjectDto,
  ProjectMemberDto,
  RegisterUserRequest,
  RoleDefinitionDto,
  RolePermissionsMatrixDto,
  StandupDto,
  TaskDto,
  TaskStreakDto,
  TeamMemberDto,
  TeamSummaryDto,
  UpdateProjectMemberRequest,
  UpdateProjectRequest,
  UpdateRolePermissionsRequest,
  UpdateRoleRequest,
  UpdateTaskStatusRequest,
  UpdateTeamMemberRequest,
  UserActivityDirectoryItemDto,
  UserActivityOverviewDto,
} from '@/contracts';
import { apiClient } from './client';
import { useAuthStore } from '../stores/auth.store';

function unwrap<T>(res: { data: { data: T } }): T {
  return res.data.data;
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export function useBootstrapStatus() {
  return useQuery({
    queryKey: ['auth', 'bootstrap-status'],
    queryFn: async () => unwrap<{ initialized: boolean }>(await apiClient.get('/auth/bootstrap-status')),
    staleTime: 60_000,
  });
}

export function useBootstrapAdmin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: BootstrapAdminRequest) =>
      unwrap<AuthUser>(await apiClient.post('/auth/register-admin', body)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['auth', 'bootstrap-status'] }),
  });
}

export function useLogin() {
  const qc = useQueryClient();
  const setAuth = useAuthStore((s) => s.setAuth);
  const setProfile = useAuthStore((s) => s.setProfile);
  return useMutation({
    mutationFn: async (body: LoginRequest) =>
      unwrap<{ user: AuthUser; tokens: AuthTokens }>(await apiClient.post('/auth/login', body)),
    onSuccess: async ({ user, tokens }) => {
      qc.clear();
      setAuth(user, tokens.accessToken, tokens.refreshToken);
      try {
        const profile = unwrap<TeamMemberDto>(await apiClient.get('/team/me'));
        setProfile(profile);
      } catch {
        setProfile(null);
      }
    },
  });
}

export function useForgotPasswordCheckEmail() {
  return useMutation({
    mutationFn: async (body: ForgotPasswordCheckEmailRequest) =>
      unwrap<ForgotPasswordCheckEmailResponse>(
        await apiClient.post('/auth/forgot-password/check-email', body),
      ),
  });
}

export function useForgotPasswordSendOtp() {
  return useMutation({
    mutationFn: async (body: ForgotPasswordSendOtpRequest) =>
      unwrap<ForgotPasswordSendOtpResponse>(
        await apiClient.post('/auth/forgot-password/send-otp', body),
      ),
  });
}

export function useForgotPasswordVerifyOtp() {
  return useMutation({
    mutationFn: async (body: ForgotPasswordVerifyOtpRequest) =>
      unwrap<ForgotPasswordVerifyOtpResponse>(
        await apiClient.post('/auth/forgot-password/verify-otp', body),
      ),
  });
}

export function useForgotPasswordReset() {
  return useMutation({
    mutationFn: async (body: ForgotPasswordResetRequest) =>
      unwrap<ForgotPasswordResetResponse>(
        await apiClient.post('/auth/forgot-password/reset-password', body),
      ),
  });
}

export function useMyProfile() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const setProfile = useAuthStore((s) => s.setProfile);
  return useQuery({
    queryKey: ['team', 'me'],
    enabled: Boolean(accessToken),
    queryFn: async () => {
      const profile = unwrap<TeamMemberDto>(await apiClient.get('/team/me'));
      setProfile(profile);
      return profile;
    },
  });
}

// ── Team ──────────────────────────────────────────────────────────────────────
export function useTeamMembers(filters?: { status?: string; companyRole?: string; department?: string }) {
  return useQuery({
    queryKey: ['team', 'members', filters],
    queryFn: async () =>
      unwrap<PaginatedResponse<TeamMemberDto>>(
        await apiClient.get('/team/members', { params: { ...filters, limit: 100 } }),
      ),
    placeholderData: (prev) => prev,
  });
}

export function useTeamMembersPaginated(params: {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  companyRole?: string;
  department?: string;
}) {
  return useQuery({
    queryKey: ['team', 'members', 'paginated', params],
    queryFn: async () =>
      unwrap<PaginatedPageResponse<TeamMemberDto>>(
        await apiClient.get('/team/members', {
          params: {
            page: params.page,
            limit: params.limit,
            search: params.search || undefined,
            status: params.status || undefined,
            companyRole: params.companyRole || undefined,
            department: params.department || undefined,
          },
        }),
      ),
    placeholderData: (prev) => prev,
  });
}

export function useTeamSummary() {
  return useQuery({
    queryKey: ['team', 'summary'],
    queryFn: async () => unwrap<TeamSummaryDto>(await apiClient.get('/team/summary')),
  });
}

export function useProvisionUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: RegisterUserRequest) =>
      unwrap<AuthUser>(await apiClient.post('/iam/users', body)),
    onSuccess: () => {
      setTimeout(() => {
        void qc.invalidateQueries({ queryKey: ['team'] });
        void qc.invalidateQueries({ queryKey: ['analytics'] });
      }, 900);
    },
  });
}

export function useUpdateTeamMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, version, data }: { id: string; version: number; data: UpdateTeamMemberRequest }) =>
      unwrap<TeamMemberDto>(
        await apiClient.patch(`/team/members/${id}`, data, {
          headers: { 'X-Version': String(version) },
        }),
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['team'] });
      void qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}

export function useDeleteTeamMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap<{ message: string }>(await apiClient.delete(`/team/members/${id}`)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['team'] });
      void qc.invalidateQueries({ queryKey: ['projects'] });
      void qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}

// ── Projects ──────────────────────────────────────────────────────────────────
export function useProjects(filters?: { status?: string; priority?: string }) {
  return useQuery({
    queryKey: ['projects', filters],
    queryFn: async () =>
      unwrap<PaginatedResponse<ProjectDto>>(
        await apiClient.get('/projects', { params: { ...filters, limit: 100 } }),
      ),
    placeholderData: (prev) => prev,
  });
}

export function useProjectsPaginated(params: {
  page: number;
  limit: number;
  search?: string;
  status?: string;
  priority?: string;
}) {
  return useQuery({
    queryKey: ['projects', 'paginated', params],
    queryFn: async () =>
      unwrap<PaginatedPageResponse<ProjectDto>>(
        await apiClient.get('/projects', {
          params: {
            page: params.page,
            limit: params.limit,
            search: params.search || undefined,
            status: params.status || undefined,
            priority: params.priority || undefined,
          },
        }),
      ),
    placeholderData: (prev) => prev,
  });
}

export function useProject(id: string) {
  return useQuery({
    queryKey: ['projects', id],
    enabled: Boolean(id),
    queryFn: async () => unwrap<ProjectDto>(await apiClient.get(`/projects/${id}`)),
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateProjectRequest) =>
      unwrap<ProjectDto>(await apiClient.post('/projects', body)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['projects'] });
      setTimeout(() => void qc.invalidateQueries({ queryKey: ['analytics'] }), 900);
    },
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, version, data }: { id: string; version: number; data: UpdateProjectRequest }) =>
      unwrap<ProjectDto>(
        await apiClient.patch(`/projects/${id}`, data, {
          headers: { 'X-Version': String(version) },
        }),
      ),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: ['projects'] });
      void qc.invalidateQueries({ queryKey: ['projects', vars.id] });
      void qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap<{ deleted: boolean; projectId: string }>(
        await apiClient.delete(`/projects/${id}`),
      ),
    onSuccess: (_, id) => {
      void qc.invalidateQueries({ queryKey: ['projects'] });
      void qc.removeQueries({ queryKey: ['projects', id] });
      void qc.invalidateQueries({ queryKey: ['tasks'] });
      void qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}

export function useProjectDocuments(projectId?: string) {
  return useQuery({
    queryKey: ['projects', projectId, 'documents'],
    enabled: Boolean(projectId),
    queryFn: async () =>
      unwrap<ProjectDocumentDto[]>(
        await apiClient.get(`/projects/${projectId}/documents`),
      ),
  });
}

export function useUploadProjectDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      projectId,
      file,
      remark,
    }: {
      projectId: string;
      file: File;
      remark: string;
    }) => {
      const buffer = await file.arrayBuffer();
      const params = new URLSearchParams({
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        remark: remark.trim(),
      });
      return unwrap<ProjectDocumentDto>(
        await apiClient.post(`/projects/${projectId}/documents?${params.toString()}`, buffer, {
          headers: {
            'Content-Type': 'application/octet-stream',
          },
          maxBodyLength: Infinity,
          maxContentLength: Infinity,
          timeout: 0,
        }),
      );
    },
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: ['projects', vars.projectId] });
      void qc.invalidateQueries({ queryKey: ['projects', vars.projectId, 'documents'] });
    },
  });
}

export function useDeleteProjectDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, documentId }: { projectId: string; documentId: string }) =>
      unwrap<{ deleted: boolean }>(
        await apiClient.delete(`/projects/${projectId}/documents/${documentId}`),
      ),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: ['projects', vars.projectId] });
      void qc.invalidateQueries({ queryKey: ['projects', vars.projectId, 'documents'] });
    },
  });
}

export function useAssignProjectManager() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      projectId,
      data,
    }: {
      projectId: string;
      data: AssignProjectManagerRequest;
    }) => unwrap<ProjectDto>(await apiClient.patch(`/projects/${projectId}/manager`, data)),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: ['projects', vars.projectId] });
      void qc.invalidateQueries({ queryKey: ['projects'] });
      void qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}

export function useAssignProjectMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, data }: { projectId: string; data: AssignProjectMemberRequest }) =>
      unwrap(await apiClient.post(`/projects/${projectId}/members`, data)),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: ['projects', vars.projectId] });
      void qc.invalidateQueries({ queryKey: ['projects'] });
      setTimeout(() => void qc.invalidateQueries({ queryKey: ['analytics'] }), 900);
    },
  });
}

export function useRemoveProjectMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, memberId }: { projectId: string; memberId: string }) =>
      unwrap(await apiClient.delete(`/projects/${projectId}/members/${memberId}`)),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: ['projects', vars.projectId] });
      void qc.invalidateQueries({ queryKey: ['projects'] });
      void qc.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}

export function useBatchAssignProjectMembers() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      projectId,
      data,
    }: {
      projectId: string;
      data: BatchAssignProjectMembersRequest;
    }) =>
      unwrap<{ added: ProjectMemberDto[]; skippedCount: number }>(
        await apiClient.post(`/projects/${projectId}/members/batch`, data),
      ),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: ['projects', vars.projectId] });
      void qc.invalidateQueries({ queryKey: ['projects'] });
      setTimeout(() => void qc.invalidateQueries({ queryKey: ['analytics'] }), 900);
    },
  });
}

export function useUpdateProjectMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      projectId,
      memberId,
      data,
    }: {
      projectId: string;
      memberId: string;
      data: UpdateProjectMemberRequest;
    }) =>
      unwrap<ProjectMemberDto>(
        await apiClient.patch(`/projects/${projectId}/members/${memberId}`, data),
      ),
    onSuccess: (_, vars) => {
      void qc.invalidateQueries({ queryKey: ['projects', vars.projectId] });
      void qc.invalidateQueries({ queryKey: ['projects'] });
    },
  });
}

// ── Tasks & Standups ──────────────────────────────────────────────────────────
export function useTasks(filters?: { projectId?: string; assigneeMemberId?: string; status?: string; taskDate?: string }) {
  return useQuery({
    queryKey: ['tasks', filters],
    queryFn: async () =>
      unwrap<PaginatedResponse<TaskDto>>(
        await apiClient.get('/tasks', { params: { ...filters, limit: 80 } }),
      ),
    placeholderData: (prev) => prev,
  });
}

export function useMyTodayTasks() {
  return useQuery({
    queryKey: ['tasks', 'my-today'],
    queryFn: async () => unwrap<TaskDto[]>(await apiClient.get('/tasks/my-today')),
  });
}

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateTaskRequest) =>
      unwrap<TaskDto>(await apiClient.post('/tasks', body)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks'] });
      setTimeout(() => void qc.invalidateQueries({ queryKey: ['analytics'] }), 900);
    },
  });
}

export function useBatchCreateTasks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: BatchCreateTasksRequest) =>
      unwrap<{ created: TaskDto[]; count: number }>(await apiClient.post('/tasks/batch', body)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks'] });
      setTimeout(() => void qc.invalidateQueries({ queryKey: ['analytics'] }), 900);
    },
  });
}

export function useUpdateTaskStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, version, data }: { id: string; version: number; data: UpdateTaskStatusRequest }) =>
      unwrap<TaskDto>(
        await apiClient.patch(`/tasks/${id}/status`, data, {
          headers: { 'X-Version': String(version) },
        }),
      ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['tasks'] });
      setTimeout(() => void qc.invalidateQueries({ queryKey: ['analytics'] }), 900);
    },
  });
}

export function useStandups(filters?: { projectId?: string; memberId?: string }) {
  return useQuery({
    queryKey: ['standups', filters],
    queryFn: async () =>
      unwrap<PaginatedResponse<StandupDto>>(
        await apiClient.get('/tasks/standups', { params: { ...filters, limit: 30 } }),
      ),
  });
}

export function useCreateStandup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateStandupRequest) =>
      unwrap<StandupDto>(await apiClient.post('/tasks/standups', body)),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['standups'] }),
  });
}

export function useStreak(memberId?: string) {
  return useQuery({
    queryKey: ['streak', memberId],
    enabled: Boolean(memberId),
    queryFn: async () => unwrap<TaskStreakDto>(await apiClient.get(`/tasks/streaks/${memberId}`)),
  });
}

// ── Notifications ─────────────────────────────────────────────────────────────
export function useNotifications(unreadOnly = false) {
  return useQuery({
    queryKey: ['notifications', { unreadOnly }],
    queryFn: async () =>
      unwrap<PaginatedResponse<NotificationDto>>(
        await apiClient.get('/notifications', { params: { unreadOnly: String(unreadOnly), limit: 30 } }),
      ),
  });
}

export function useUnreadCount() {
  const accessToken = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: ['notifications', 'unread-count'],
    enabled: Boolean(accessToken),
    queryFn: async () => unwrap<{ count: number }>(await apiClient.get('/notifications/count-unread')),
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => unwrap(await apiClient.patch(`/notifications/${id}/read`)),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => unwrap(await apiClient.post('/notifications/read-all')),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

// ── Analytics & Audit ─────────────────────────────────────────────────────────
export function useAnalyticsOverview(projectId?: string) {
  return useQuery({
    queryKey: ['analytics', 'overview', projectId],
    queryFn: async () =>
      unwrap<AnalyticsOverviewDto>(
        await apiClient.get('/analytics/overview', { params: projectId ? { projectId } : {} }),
      ),
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });
}

export function useDailySnapshots(projectId?: string) {
  return useQuery({
    queryKey: ['analytics', 'snapshots', projectId],
    queryFn: async () =>
      unwrap<DailySnapshotDto[]>(
        await apiClient.get('/analytics/daily-snapshots', { params: projectId ? { projectId } : {} }),
      ),
  });
}

export function useMemberScores() {
  return useQuery({
    queryKey: ['analytics', 'scores'],
    queryFn: async () => unwrap<MemberScoreDto[]>(await apiClient.get('/analytics/member-scores')),
  });
}

export interface AuditLogItem {
  id: string;
  correlationId: string | null;
  actorUserId: string | null;
  eventType: string;
  aggregateType: string;
  aggregateId: string;
  payload: unknown;
  createdAt: string;
}

export function useAuditLogs(filters?: { eventType?: string; aggregateType?: string }) {
  return useQuery({
    queryKey: ['audit', 'logs', filters],
    queryFn: async () =>
      unwrap<PaginatedResponse<AuditLogItem>>(
        await apiClient.get('/audit/logs', { params: { ...filters, limit: 40 } }),
      ),
    placeholderData: (prev) => prev,
  });
}

// ── Role Assign & Manage Roles ────────────────────────────────────────────────
export function useMyPermissions() {
  const token = useAuthStore((s) => s.accessToken);
  const setAllowedModules = useAuthStore((s) => s.setAllowedModules);
  const setApiPermissions = useAuthStore((s) => s.setApiPermissions);

  return useQuery({
    queryKey: ['roles', 'my-permissions'],
    queryFn: async () => {
      const data = unwrap<MyPermissionsResponse>(await apiClient.get('/roles/my-permissions'));
      if (data?.allowedModules) {
        setAllowedModules(data.allowedModules);
      }
      if (data?.apiPermissions) {
        setApiPermissions(data.apiPermissions);
      }
      return data;
    },
    enabled: Boolean(token),
    staleTime: 60_000,
  });
}

export function useRoles() {
  const token = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: ['roles', 'list'],
    queryFn: async () => unwrap<RoleDefinitionDto[]>(await apiClient.get('/roles')),
    enabled: Boolean(token),
    staleTime: 30_000,
  });
}

export function usePaginatedRoles(page: number, limit = 8, search = '') {
  const token = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: ['roles', 'paginated', { page, limit, search }],
    queryFn: async () =>
      unwrap<PaginatedRolesResponseDto>(
        await apiClient.get(`/roles/page/${page}`, {
          params: {
            limit,
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        }),
      ),
    enabled: Boolean(token),
    placeholderData: (prev) => prev,
  });
}

export function useCreateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateRoleRequest) =>
      unwrap<RoleDefinitionDto>(await apiClient.post('/roles', body)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}

export function useUpdateRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateRoleRequest }) =>
      unwrap<RoleDefinitionDto>(await apiClient.patch(`/roles/${id}`, data)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['roles'] });
      void qc.invalidateQueries({ queryKey: ['team'] });
    },
  });
}

export function useDeleteRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) =>
      unwrap<{ message: string }>(await apiClient.delete(`/roles/${id}`)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}

export function useRoleMatrix(page?: number, limit = 8) {
  const token = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: ['roles', 'matrix', { page, limit }],
    queryFn: async () =>
      unwrap<RolePermissionsMatrixDto>(
        await apiClient.get('/roles/matrix', {
          params: page ? { page, limit } : {},
        }),
      ),
    enabled: Boolean(token),
    placeholderData: (prev) => prev,
  });
}

export function useUpdateRoleMatrix() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: UpdateRolePermissionsRequest) =>
      unwrap<{ message: string }>(await apiClient.put('/roles/matrix', body)),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}

export function useResetRoleMatrix() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () =>
      unwrap<{ message: string }>(await apiClient.post('/roles/matrix/reset')),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}

// ── User Activity ─────────────────────────────────────────────────────────────
export function useActivityUsers() {
  const token = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: ['user-activity', 'users'],
    enabled: Boolean(token),
    queryFn: async () =>
      unwrap<UserActivityDirectoryItemDto[]>(await apiClient.get('/user-activity/users')),
  });
}

export function useUserActivity(
  userId: string | undefined,
  filters?: { dateFrom?: string; dateTo?: string; projectId?: string; category?: string },
) {
  const token = useAuthStore((s) => s.accessToken);
  return useQuery({
    queryKey: ['user-activity', 'user', userId, filters],
    enabled: Boolean(token && userId),
    queryFn: async () =>
      unwrap<UserActivityOverviewDto>(
        await apiClient.get(`/user-activity/users/${userId}`, {
          params: filters,
        }),
      ),
    placeholderData: (prev) => prev,
  });
}
