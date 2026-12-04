import { z } from 'zod';
import { AppModule, Permission } from '../rbac/permissions.js';

export const RoleCodeSchema = z
  .string()
  .trim()
  .min(2, 'Role code must be at least 2 characters')
  .max(64, 'Role code must be at most 64 characters')
  .regex(/^[A-Za-z0-9_ -]+$/, 'Role code may only contain letters, numbers, spaces, hyphens, or underscores');

export const RoleDefinitionSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  color: z.string(),
  isSystem: z.boolean(),
  isLocked: z.boolean(),
  permissions: z.array(z.nativeEnum(Permission)),
  memberCount: z.number().int().default(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type RoleDefinitionDto = z.infer<typeof RoleDefinitionSchema>;

export const RolePaginationMetaSchema = z.object({
  page: z.number().int().min(1),
  limit: z.number().int().min(1),
  total: z.number().int().min(0),
  totalPages: z.number().int().min(1),
  hasNext: z.boolean(),
  hasPrev: z.boolean(),
});
export type RolePaginationMetaDto = z.infer<typeof RolePaginationMetaSchema>;

export const PaginatedRolesResponseSchema = z.object({
  items: z.array(RoleDefinitionSchema),
  pagination: RolePaginationMetaSchema,
});
export type PaginatedRolesResponseDto = z.infer<typeof PaginatedRolesResponseSchema>;

export const CreateRoleRequestSchema = z.object({
  name: z.string().trim().min(2, 'Role name must be at least 2 characters').max(100),
  code: RoleCodeSchema.optional(),
  description: z.string().trim().max(255).nullable().optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a valid hex code')
    .default('#5b6cf6'),
  permissions: z.array(z.nativeEnum(Permission)).optional(),
  allowedModules: z.array(z.nativeEnum(AppModule)).optional(),
});
export type CreateRoleRequest = z.infer<typeof CreateRoleRequestSchema>;

export const UpdateRoleRequestSchema = z.object({
  name: z.string().trim().min(2, 'Role name must be at least 2 characters').max(100).optional(),
  code: RoleCodeSchema.optional(),
  description: z.string().trim().max(255).nullable().optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a valid hex code')
    .optional(),
  permissions: z.array(z.nativeEnum(Permission)).optional(),
});
export type UpdateRoleRequest = z.infer<typeof UpdateRoleRequestSchema>;

export const RoleModulePermissionSchema = z.object({
  role: z.string().min(2).max(64),
  moduleKey: z.nativeEnum(AppModule),
  isEnabled: z.boolean(),
});
export type RoleModulePermissionDto = z.infer<typeof RoleModulePermissionSchema>;

export const UpdateRolePermissionsRequestSchema = z.object({
  permissions: z.array(RoleModulePermissionSchema).min(1),
});
export type UpdateRolePermissionsRequest = z.infer<typeof UpdateRolePermissionsRequestSchema>;

export const RolePermissionsMatrixSchema = z.object({
  roles: z.array(z.string()),
  roleDetails: z.array(RoleDefinitionSchema).optional(),
  modules: z.array(
    z.object({
      key: z.nativeEnum(AppModule),
      label: z.string(),
      path: z.string(),
      description: z.string(),
      icon: z.string(),
    }),
  ),
  permissions: z.array(RoleModulePermissionSchema),
  pagination: RolePaginationMetaSchema.optional(),
});
export type RolePermissionsMatrixDto = z.infer<typeof RolePermissionsMatrixSchema>;

export const MyPermissionsResponseSchema = z.object({
  role: z.string(),
  allowedModules: z.array(z.nativeEnum(AppModule)),
  apiPermissions: z.array(z.nativeEnum(Permission)).optional(),
});
export type MyPermissionsResponse = z.infer<typeof MyPermissionsResponseSchema>;
