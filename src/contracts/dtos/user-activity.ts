import { z } from 'zod';

export type UserSessionStatus = 'ACTIVE' | 'LOGGED_OUT' | 'EXPIRED';
export type UserActivityCategory = 'AUTH' | 'PROJECT' | 'TASK' | 'STANDUP' | 'TEAM' | 'IAM';

export const UserSessionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  loginAt: z.string(),
  lastSeenAt: z.string(),
  logoutAt: z.string().nullable(),
  durationSeconds: z.number().nullable(),
  status: z.enum(['ACTIVE', 'LOGGED_OUT', 'EXPIRED']),
  ipAddress: z.string().nullable(),
  userAgent: z.string().nullable(),
});
export type UserSessionDto = z.infer<typeof UserSessionSchema>;

export const UserWorkAssignmentSchema = z.object({
  taskId: z.string(),
  title: z.string(),
  projectId: z.string(),
  projectCode: z.string(),
  projectName: z.string(),
  status: z.string(),
  priority: z.string(),
  taskDate: z.string(),
  dueDate: z.string().nullable(),
  estimatedMinutes: z.number().nullable(),
  actualMinutes: z.number().nullable(),
  assignedByMemberId: z.string(),
  assignedByName: z.string(),
  assigneeMemberId: z.string(),
  assigneeName: z.string(),
  completedAt: z.string().nullable(),
  updatedAt: z.string(),
});
export type UserWorkAssignmentDto = z.infer<typeof UserWorkAssignmentSchema>;

export const UserDailyProgressSchema = z.object({
  date: z.string(),
  loginCount: z.number().int(),
  activeSessionMinutes: z.number(),
  tasksAssigned: z.number().int(),
  tasksCompleted: z.number().int(),
  tasksInProgress: z.number().int(),
  tasksBlocked: z.number().int(),
  minutesLogged: z.number().int(),
  standupLogged: z.boolean(),
  eventsCount: z.number().int(),
});
export type UserDailyProgressDto = z.infer<typeof UserDailyProgressSchema>;

export const UserActivityTimelineItemSchema = z.object({
  id: z.string(),
  occurredAt: z.string(),
  category: z.enum(['AUTH', 'PROJECT', 'TASK', 'STANDUP', 'TEAM', 'IAM']),
  eventType: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  projectId: z.string().nullable(),
  projectName: z.string().nullable(),
  actorUserId: z.string().nullable(),
  actorName: z.string().nullable(),
  subjectUserId: z.string().nullable(),
  subjectName: z.string().nullable(),
  metadata: z.record(z.unknown()).nullable(),
});
export type UserActivityTimelineItemDto = z.infer<typeof UserActivityTimelineItemSchema>;

export interface UserActivityDirectoryItemDto {
  userId: string;
  memberId: string | null;
  fullName: string;
  email: string;
  systemRole: string;
  companyRole: string | null;
  department: string | null;
  avatarColor: string;
  isActive: boolean;
  isOnline: boolean;
  lastLoginAt: string | null;
  lastLogoutAt: string | null;
  openTasksCount: number;
  completedTodayCount: number;
}

export interface UserActivityOverviewDto {
  user: UserActivityDirectoryItemDto;
  kpis: {
    lastLoginAt: string | null;
    lastLogoutAt: string | null;
    totalSessions: number;
    totalActiveMinutes: number;
    assignedToCount: number;
    assignedToCompleted: number;
    assignedByCount: number;
    completionRate: number;
  };
  sessions: UserSessionDto[];
  assignedToUser: UserWorkAssignmentDto[];
  assignedByUser: UserWorkAssignmentDto[];
  dailyProgress: UserDailyProgressDto[];
  timeline: UserActivityTimelineItemDto[];
}

export const UserActivityQuerySchema = z.object({
  dateFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dateTo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  projectId: z.string().uuid().optional(),
  category: z.enum(['AUTH', 'PROJECT', 'TASK', 'STANDUP', 'TEAM', 'IAM']).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(80),
});
export type UserActivityQuery = z.infer<typeof UserActivityQuerySchema>;
