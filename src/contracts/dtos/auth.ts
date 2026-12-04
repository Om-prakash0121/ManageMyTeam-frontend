import { z } from 'zod';
import { Seniority, SystemRole } from '../rbac/permissions.js';

const RoleStringSchema = z.string().trim().min(2).max(64);

export const LoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const RegisterUserRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  systemRole: RoleStringSchema.default(SystemRole.DEVELOPER),
  fullName: z.string().min(2).max(150),
  companyRole: RoleStringSchema,
  department: z.string().max(100).nullable().optional(),
  seniority: z.nativeEnum(Seniority).default(Seniority.MID),
  dailyCapacityHours: z.coerce.number().min(1).max(24).default(8),
  avatarColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .default('#6366f1'),
});
export type RegisterUserRequest = z.infer<typeof RegisterUserRequestSchema>;

export const BootstrapAdminRequestSchema = RegisterUserRequestSchema.omit({
  systemRole: true,
});
export type BootstrapAdminRequest = z.infer<typeof BootstrapAdminRequestSchema>;

export const RefreshTokenRequestSchema = z.object({
  refreshToken: z.string().min(1),
});
export type RefreshTokenRequest = z.infer<typeof RefreshTokenRequestSchema>;

export const ChangeUserRoleRequestSchema = z.object({
  systemRole: RoleStringSchema,
});
export type ChangeUserRoleRequest = z.infer<typeof ChangeUserRoleRequestSchema>;

export const ChangeUserStatusRequestSchema = z.object({
  isActive: z.boolean(),
});
export type ChangeUserStatusRequest = z.infer<typeof ChangeUserStatusRequestSchema>;

export const AuthTokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
  expiresIn: z.number(),
});
export type AuthTokens = z.infer<typeof AuthTokensSchema>;

export const AuthUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  systemRole: RoleStringSchema,
  isActive: z.boolean(),
  memberId: z.string().uuid().nullable().optional(),
  fullName: z.string().optional(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const ForgotPasswordCheckEmailRequestSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});
export type ForgotPasswordCheckEmailRequest = z.infer<typeof ForgotPasswordCheckEmailRequestSchema>;

export interface ForgotPasswordCheckEmailResponse {
  exists: boolean;
  isActive: boolean;
  message: string;
}

export const ForgotPasswordSendOtpRequestSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  previousOtpToken: z.string().optional(),
});
export type ForgotPasswordSendOtpRequest = z.infer<typeof ForgotPasswordSendOtpRequestSchema>;

export interface ForgotPasswordSendOtpResponse {
  otpToken: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
  sentAt: string;
  expiresAt: string;
}

export const ForgotPasswordVerifyOtpRequestSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter the 6-digit OTP sent to your email'),
  otpToken: z.string().min(1, 'Verification session token is required'),
});
export type ForgotPasswordVerifyOtpRequest = z.infer<typeof ForgotPasswordVerifyOtpRequestSchema>;

export interface ForgotPasswordVerifyOtpResponse {
  verified: boolean;
  resetToken: string;
  expiresInSeconds: number;
}

export const ForgotPasswordResetRequestSchema = z
  .object({
    email: z.string().trim().email('Enter a valid email address'),
    resetToken: z.string().min(1, 'Password reset session token is required'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128),
    confirmPassword: z.string().min(8, 'Confirm password must be at least 8 characters').max(128),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'New password and confirm password do not match',
    path: ['confirmPassword'],
  });
export type ForgotPasswordResetRequest = z.infer<typeof ForgotPasswordResetRequestSchema>;

export interface ForgotPasswordResetResponse {
  reset: boolean;
  message: string;
}
