import { z } from 'zod';
import { TaskPriority, TaskStatus } from '../rbac/permissions.js';

export const ChecklistItemSchema = z.object({
  id: z.string(),
  text: z.string().min(1).max(300),
  completed: z.boolean(),
});
export type ChecklistItemDto = z.infer<typeof ChecklistItemSchema>;

export const TaskSchema = z.object({
  id: z.string().uuid(),
  projectId: z.string().uuid(),
  projectName: z.string().optional(),
  assigneeMemberId: z.string().uuid(),
  assigneeName: z.string().optional(),
  assignedByMemberId: z.string().uuid(),
  assignedByName: z.string().optional(),
  title: z.string(),
  description: z.string().nullable(),
  status: z.nativeEnum(TaskStatus),
  priority: z.nativeEnum(TaskPriority),
  dueDate: z.string().nullable(),
  taskDate: z.string(),
  estimatedMinutes: z.number().int().nullable(),
  actualMinutes: z.number().int().nullable(),
  checklist: z.array(ChecklistItemSchema),
  version: z.number().int(),
  completedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type TaskDto = z.infer<typeof TaskSchema>;

export const CreateTaskRequestSchema = z.object({
  projectId: z.string().uuid(),
  assigneeMemberId: z.string().uuid(),
  title: z.string().min(2).max(500),
  description: z.string().max(5000).nullable().optional(),
  priority: z.nativeEnum(TaskPriority).default(TaskPriority.MEDIUM),
  dueDate: z.string().nullable().optional(),
  taskDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  estimatedMinutes: z.coerce.number().int().min(5).max(1440).nullable().optional(),
  checklist: z.array(ChecklistItemSchema).max(30).default([]),
});
export type CreateTaskRequest = z.infer<typeof CreateTaskRequestSchema>;

export const BatchTaskItemSchema = z.object({
  assigneeMemberId: z.string().uuid(),
  title: z.string().min(2).max(500),
  description: z.string().max(5000).nullable().optional(),
  priority: z.nativeEnum(TaskPriority).default(TaskPriority.MEDIUM),
  dueDate: z.string().nullable().optional(),
  estimatedMinutes: z.coerce.number().int().min(5).max(1440).nullable().optional(),
  checklist: z.array(ChecklistItemSchema).max(30).default([]),
});
export type BatchTaskItemInput = z.infer<typeof BatchTaskItemSchema>;

export const BatchCreateTasksRequestSchema = z.object({
  projectId: z.string().uuid(),
  taskDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Must be YYYY-MM-DD'),
  tasks: z.array(BatchTaskItemSchema).min(1).max(50),
});
export type BatchCreateTasksRequest = z.infer<typeof BatchCreateTasksRequestSchema>;

export const UpdateTaskRequestSchema = z.object({
  title: z.string().min(2).max(500).optional(),
  description: z.string().max(5000).nullable().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  dueDate: z.string().nullable().optional(),
  taskDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  estimatedMinutes: z.coerce.number().int().min(5).max(1440).nullable().optional(),
  checklist: z.array(ChecklistItemSchema).max(30).optional(),
});
export type UpdateTaskRequest = z.infer<typeof UpdateTaskRequestSchema>;

export const UpdateTaskStatusRequestSchema = z.object({
  status: z.nativeEnum(TaskStatus),
  actualMinutes: z.coerce.number().int().min(1).max(2880).nullable().optional(),
});
export type UpdateTaskStatusRequest = z.infer<typeof UpdateTaskStatusRequestSchema>;

export const StandupSchema = z.object({
  id: z.string().uuid(),
  memberId: z.string().uuid(),
  memberName: z.string().optional(),
  projectId: z.string().uuid(),
  projectName: z.string().optional(),
  standupDate: z.string(),
  yesterdaySummary: z.string().nullable(),
  todayPlan: z.string(),
  blockers: z.string().nullable(),
  mood: z.number().int().min(1).max(5),
  createdAt: z.string(),
});
export type StandupDto = z.infer<typeof StandupSchema>;

export const CreateStandupRequestSchema = z.object({
  projectId: z.string().uuid(),
  standupDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  yesterdaySummary: z.string().max(2000).nullable().optional(),
  todayPlan: z.string().min(3).max(2000),
  blockers: z.string().max(2000).nullable().optional(),
  mood: z.coerce.number().int().min(1).max(5).default(3),
});
export type CreateStandupRequest = z.infer<typeof CreateStandupRequestSchema>;

export const TaskStreakSchema = z.object({
  memberId: z.string().uuid(),
  currentStreak: z.number().int(),
  longestStreak: z.number().int(),
  lastCompletedDate: z.string().nullable(),
});
export type TaskStreakDto = z.infer<typeof TaskStreakSchema>;
