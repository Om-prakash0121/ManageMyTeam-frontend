import { z } from 'zod';

export const DailySnapshotSchema = z.object({
  snapshotDate: z.string(),
  projectId: z.string().uuid(),
  tasksCreated: z.number().int(),
  tasksCompleted: z.number().int(),
  minutesLogged: z.number().int(),
  activeMembers: z.number().int(),
});
export type DailySnapshotDto = z.infer<typeof DailySnapshotSchema>;

export const MemberScoreSchema = z.object({
  memberId: z.string().uuid(),
  fullName: z.string(),
  avatarColor: z.string(),
  completedCount: z.number().int(),
  onTimeCount: z.number().int(),
  currentStreak: z.number().int(),
});
export type MemberScoreDto = z.infer<typeof MemberScoreSchema>;

export const GalaxyNodeSchema = z.object({
  id: z.string(),
  type: z.enum(['project', 'member']),
  label: z.string(),
  subLabel: z.string().optional(),
  x: z.number(),
  y: z.number(),
  z: z.number(),
  size: z.number(),
  color: z.string(),
  status: z.string(),
  activeTasks: z.number().int().default(0),
  completedTasks: z.number().int().default(0),
  connections: z.array(z.string()),
});
export type GalaxyNodeDto = z.infer<typeof GalaxyNodeSchema>;

export const AnalyticsOverviewSchema = z.object({
  kpis: z.object({
    totalProjects: z.number().int(),
    activeMembers: z.number().int(),
    totalTasksWeek: z.number().int(),
    completedTasksWeek: z.number().int(),
    completionRateWeek: z.number(),
    avgVelocity: z.number(),
    topStreak: z.number().int(),
  }),
  dailySnapshots: z.array(DailySnapshotSchema),
  memberScores: z.array(MemberScoreSchema),
  galaxyNodes: z.array(GalaxyNodeSchema),
});
export type AnalyticsOverviewDto = z.infer<typeof AnalyticsOverviewSchema>;
