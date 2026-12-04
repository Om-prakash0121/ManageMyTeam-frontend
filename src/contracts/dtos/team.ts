import { z } from 'zod';
import { MemberStatus, Seniority } from '../rbac/permissions.js';

const RoleStringSchema = z.string().trim().min(2).max(64);

export const TeamMemberSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  fullName: z.string(),
  email: z.string().email(),
  companyRole: RoleStringSchema,
  systemRole: RoleStringSchema.optional(),
  department: z.string().nullable(),
  seniority: z.nativeEnum(Seniority),
  dailyCapacityHours: z.number(),
  avatarColor: z.string(),
  status: z.nativeEnum(MemberStatus),
  version: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type TeamMemberDto = z.infer<typeof TeamMemberSchema>;

export const UpdateTeamMemberRequestSchema = z.object({
  fullName: z.string().min(2).max(150).optional(),
  companyRole: RoleStringSchema.optional(),
  systemRole: RoleStringSchema.optional(),
  department: z.string().max(100).nullable().optional(),
  seniority: z.nativeEnum(Seniority).optional(),
  dailyCapacityHours: z.coerce.number().min(1).max(24).optional(),
  avatarColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  status: z.nativeEnum(MemberStatus).optional(),
});
export type UpdateTeamMemberRequest = z.infer<typeof UpdateTeamMemberRequestSchema>;

export const TeamSummarySchema = z.object({
  totalMembers: z.number().int(),
  byRole: z.record(z.string(), z.number().int()),
  byStatus: z.record(z.string(), z.number().int()),
  totalCapacityHours: z.number(),
});
export type TeamSummaryDto = z.infer<typeof TeamSummarySchema>;
