import { z } from 'zod';
import { ProjectPriority, ProjectRole, ProjectStatus } from '../rbac/permissions.js';

export const ProjectRepoLinkSchema = z.object({
  id: z.string(),
  label: z.string().min(1).max(100),
  url: z.string().url('Must be a valid URL'),
});
export type ProjectRepoLink = z.infer<typeof ProjectRepoLinkSchema>;

export const ProjectMemberSchema = z.object({
  id: z.string().uuid(),
  projectId: z.string().uuid(),
  memberId: z.string().uuid(),
  fullName: z.string().optional(),
  email: z.string().optional(),
  companyRole: z.string().optional(),
  projectRole: z.nativeEnum(ProjectRole),
  allocatedHours: z.number().nullable(),
  joinedAt: z.string(),
  assignedRepoLinks: z.array(ProjectRepoLinkSchema).nullable().optional(),
});
export type ProjectMemberDto = z.infer<typeof ProjectMemberSchema>;

export const ProjectDocumentSchema = z.object({
  id: z.string().uuid(),
  projectId: z.string().uuid(),
  fileName: z.string(),
  mimeType: z.string(),
  fileExt: z.string(),
  fileSize: z.number().int(),
  remark: z.string().nullable().optional(),
  uploadedByUserId: z.string().uuid(),
  uploadedByName: z.string().nullable().optional(),
  createdAt: z.string(),
});
export type ProjectDocumentDto = z.infer<typeof ProjectDocumentSchema>;

export const ProjectDocumentPreviewSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('image') }),
  z.object({ kind: z.literal('pdf') }),
  z.object({ kind: z.literal('html'), html: z.string() }),
  z.object({
    kind: z.literal('slides'),
    slides: z.array(
      z.object({
        slideNumber: z.number().int(),
        title: z.string().optional(),
        paragraphs: z.array(z.string()),
        notes: z.string().optional(),
      }),
    ),
  }),
  z.object({
    kind: z.literal('sheets'),
    sheets: z.array(
      z.object({
        name: z.string(),
        rows: z.array(z.array(z.string())),
      }),
    ),
  }),
  z.object({ kind: z.literal('text'), text: z.string() }),
  z.object({ kind: z.literal('unsupported'), message: z.string() }),
]);
export type ProjectDocumentPreviewDto = z.infer<typeof ProjectDocumentPreviewSchema>;

export const ProjectSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  status: z.nativeEnum(ProjectStatus),
  priority: z.nativeEnum(ProjectPriority),
  startDate: z.string().nullable(),
  targetDate: z.string().nullable(),
  ownerMemberId: z.string().uuid(),
  managerMemberId: z.string().uuid().nullable().optional(),
  managerName: z.string().nullable().optional(),
  managerEmail: z.string().nullable().optional(),
  version: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
  members: z.array(ProjectMemberSchema).optional(),
  repoLinks: z.array(ProjectRepoLinkSchema).nullable().optional(),
  documents: z.array(ProjectDocumentSchema).optional(),
});
export type ProjectDto = z.infer<typeof ProjectSchema>;

export const AssignProjectManagerRequestSchema = z.object({
  managerMemberId: z.string().uuid(),
});
export type AssignProjectManagerRequest = z.infer<typeof AssignProjectManagerRequestSchema>;

export const CreateProjectRequestSchema = z.object({
  code: z
    .string()
    .min(2)
    .max(20)
    .regex(/^[A-Z0-9_-]+$/, 'Code must be uppercase alphanumeric with - or _'),
  name: z.string().min(2).max(255),
  description: z.string().max(5000).nullable().optional(),
  status: z.nativeEnum(ProjectStatus).default(ProjectStatus.ACTIVE),
  priority: z.nativeEnum(ProjectPriority).default(ProjectPriority.MEDIUM),
  startDate: z.string().nullable().optional(),
  targetDate: z.string().nullable().optional(),
  repoLinks: z.array(ProjectRepoLinkSchema).optional(),
});
export type CreateProjectRequest = z.infer<typeof CreateProjectRequestSchema>;

export const UpdateProjectRequestSchema = z.object({
  name: z.string().min(2).max(255).optional(),
  description: z.string().max(5000).nullable().optional(),
  status: z.nativeEnum(ProjectStatus).optional(),
  priority: z.nativeEnum(ProjectPriority).optional(),
  startDate: z.string().nullable().optional(),
  targetDate: z.string().nullable().optional(),
  repoLinks: z.array(ProjectRepoLinkSchema).optional(),
});
export type UpdateProjectRequest = z.infer<typeof UpdateProjectRequestSchema>;

export const AssignProjectMemberRequestSchema = z.object({
  memberId: z.string().uuid(),
  projectRole: z.nativeEnum(ProjectRole).default(ProjectRole.DEVELOPER),
  allocatedHours: z.coerce.number().min(0.5).max(80).nullable().optional(),
  selectedRepoLinks: z.array(ProjectRepoLinkSchema).optional(),
});
export type AssignProjectMemberRequest = z.infer<typeof AssignProjectMemberRequestSchema>;

export const BatchAssignProjectMembersRequestSchema = z.object({
  members: z.array(AssignProjectMemberRequestSchema).min(1).max(50),
});
export type BatchAssignProjectMembersRequest = z.infer<typeof BatchAssignProjectMembersRequestSchema>;

export const UpdateProjectMemberRequestSchema = z.object({
  projectRole: z.nativeEnum(ProjectRole).optional(),
  allocatedHours: z.coerce.number().min(0.5).max(24).nullable().optional(),
});
export type UpdateProjectMemberRequest = z.infer<typeof UpdateProjectMemberRequestSchema>;
