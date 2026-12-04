import type { ProjectRepoLink } from '../dtos/project.js';

export interface DomainEvent<TType extends string = string, TPayload = unknown> {
  eventId: string;
  eventType: TType;
  version: number;
  occurredAt: string;
  correlationId: string;
  actorId: string | null;
  payload: TPayload;
}

function generateId(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createEvent<TType extends string, TPayload>(
  eventType: TType,
  payload: TPayload,
  options: { correlationId?: string; actorId?: string | null; version?: number } = {},
): DomainEvent<TType, TPayload> {
  return {
    eventId: generateId(),
    eventType,
    version: options.version ?? 1,
    occurredAt: new Date().toISOString(),
    correlationId: options.correlationId ?? generateId(),
    actorId: options.actorId ?? null,
    payload,
  };
}

// ── IAM Events ────────────────────────────────────────────────────────────────
export interface IamUserCreatedPayload {
  userId: string;
  email: string;
  systemRole: string;
  fullName: string;
  companyRole: string;
  department: string | null;
  seniority: string;
  dailyCapacityHours: number;
  avatarColor: string;
}
export type IamUserCreatedEvent = DomainEvent<'iam.user.created.v1', IamUserCreatedPayload>;

export interface IamUserRoleChangedPayload {
  userId: string;
  oldRole: string;
  newRole: string;
}
export type IamUserRoleChangedEvent = DomainEvent<'iam.user.role_changed.v1', IamUserRoleChangedPayload>;

export interface IamUserStatusChangedPayload {
  userId: string;
  isActive: boolean;
}
export type IamUserStatusChangedEvent = DomainEvent<'iam.user.status_changed.v1', IamUserStatusChangedPayload>;

export interface IamUserLoggedInPayload {
  userId: string;
  email: string;
  sessionId: string;
  loginAt: string;
  ipAddress: string | null;
  userAgent: string | null;
}
export type IamUserLoggedInEvent = DomainEvent<'iam.user.logged_in.v1', IamUserLoggedInPayload>;

export interface IamUserLoggedOutPayload {
  userId: string;
  sessionId: string;
  logoutAt: string;
  durationSeconds: number | null;
}
export type IamUserLoggedOutEvent = DomainEvent<'iam.user.logged_out.v1', IamUserLoggedOutPayload>;

export interface IamUserPasswordResetPayload {
  userId: string;
  email: string;
  resetAt: string;
}
export type IamUserPasswordResetEvent = DomainEvent<
  'iam.user.password_reset.v1',
  IamUserPasswordResetPayload
>;

// ── Team Events ───────────────────────────────────────────────────────────────
export interface TeamMemberUpsertedPayload {
  memberId: string;
  userId: string;
  fullName: string;
  email: string;
  companyRole: string;
  department: string | null;
  seniority: string;
  dailyCapacityHours: number;
  avatarColor: string;
  status: string;
}
export type TeamMemberUpsertedEvent = DomainEvent<'team.member.upserted.v1', TeamMemberUpsertedPayload>;

export interface TeamMemberDeletedPayload {
  memberId: string;
  userId: string;
  email: string;
  fullName: string;
}
export type TeamMemberDeletedEvent = DomainEvent<'team.member.deleted.v1', TeamMemberDeletedPayload>;

export interface TeamMemberCapacityUpdatedPayload {
  memberId: string;
  dailyCapacityHours: number;
}
export type TeamMemberCapacityUpdatedEvent = DomainEvent<'team.member.capacity_updated.v1', TeamMemberCapacityUpdatedPayload>;

// ── Project Events ────────────────────────────────────────────────────────────
export interface ProjectCreatedPayload {
  projectId: string;
  code: string;
  name: string;
  ownerMemberId: string;
  status: string;
  priority: string;
}
export type ProjectCreatedEvent = DomainEvent<'project.created.v1', ProjectCreatedPayload>;

export interface ProjectUpdatedPayload {
  projectId: string;
  name: string;
  status: string;
  priority: string;
}
export type ProjectUpdatedEvent = DomainEvent<'project.updated.v1', ProjectUpdatedPayload>;

export interface ProjectDeletedPayload {
  projectId: string;
  code: string;
  name: string;
}
export type ProjectDeletedEvent = DomainEvent<'project.deleted.v1', ProjectDeletedPayload>;

export interface ProjectMemberAssignedPayload {
  projectId: string;
  projectName: string;
  memberId: string;
  memberUserId: string;
  memberFullName: string;
  memberEmail?: string;
  projectRole: string;
  selectedRepoLinks?: ProjectRepoLink[];
}
export type ProjectMemberAssignedEvent = DomainEvent<'project.member.assigned.v1', ProjectMemberAssignedPayload>;

export interface ProjectMemberRemovedPayload {
  projectId: string;
  memberId: string;
}
export type ProjectMemberRemovedEvent = DomainEvent<'project.member.removed.v1', ProjectMemberRemovedPayload>;

// ── Task Events ───────────────────────────────────────────────────────────────
export interface TaskCreatedPayload {
  taskId: string;
  projectId: string;
  assigneeMemberId: string;
  assigneeUserId: string;
  assignedByMemberId: string;
  title: string;
  priority: string;
  taskDate: string;
  estimatedMinutes: number | null;
}
export type TaskCreatedEvent = DomainEvent<'task.created.v1', TaskCreatedPayload>;

export interface TaskAssignedPayload {
  taskId: string;
  projectId: string;
  projectName: string;
  assigneeMemberId: string;
  assigneeUserId: string;
  assignedByMemberId: string;
  assignedByName: string;
  title: string;
  taskDate: string;
}
export type TaskAssignedEvent = DomainEvent<'task.assigned.v1', TaskAssignedPayload>;

export interface TaskStatusChangedPayload {
  taskId: string;
  projectId: string;
  assigneeMemberId: string;
  assigneeUserId: string;
  oldStatus: string;
  newStatus: string;
}
export type TaskStatusChangedEvent = DomainEvent<'task.status_changed.v1', TaskStatusChangedPayload>;

export interface TaskCompletedPayload {
  taskId: string;
  projectId: string;
  assigneeMemberId: string;
  assigneeUserId: string;
  assignedByMemberId: string;
  assignedByUserId: string;
  title: string;
  actualMinutes: number | null;
  completedAt: string;
  taskDate: string;
}
export type TaskCompletedEvent = DomainEvent<'task.completed.v1', TaskCompletedPayload>;

export interface TaskStandupLoggedPayload {
  standupId: string;
  memberId: string;
  memberUserId: string;
  projectId: string;
  standupDate: string;
}
export type TaskStandupLoggedEvent = DomainEvent<'task.standup_logged.v1', TaskStandupLoggedPayload>;

export type AnyDomainEvent =
  | IamUserCreatedEvent
  | IamUserRoleChangedEvent
  | IamUserStatusChangedEvent
  | IamUserLoggedInEvent
  | IamUserLoggedOutEvent
  | IamUserPasswordResetEvent
  | TeamMemberUpsertedEvent
  | TeamMemberDeletedEvent
  | TeamMemberCapacityUpdatedEvent
  | ProjectCreatedEvent
  | ProjectUpdatedEvent
  | ProjectDeletedEvent
  | ProjectMemberAssignedEvent
  | ProjectMemberRemovedEvent
  | TaskCreatedEvent
  | TaskAssignedEvent
  | TaskStatusChangedEvent
  | TaskCompletedEvent
  | TaskStandupLoggedEvent;

export const ALL_EVENT_TYPES = [
  'iam.user.created.v1',
  'iam.user.role_changed.v1',
  'iam.user.status_changed.v1',
  'iam.user.logged_in.v1',
  'iam.user.logged_out.v1',
  'iam.user.password_reset.v1',
  'team.member.upserted.v1',
  'team.member.deleted.v1',
  'team.member.capacity_updated.v1',
  'project.created.v1',
  'project.updated.v1',
  'project.deleted.v1',
  'project.member.assigned.v1',
  'project.member.removed.v1',
  'task.created.v1',
  'task.assigned.v1',
  'task.status_changed.v1',
  'task.completed.v1',
  'task.standup_logged.v1',
] as const;
