import { z } from 'zod';
import { NotificationType } from '../rbac/permissions.js';

export const NotificationSchema = z.object({
  id: z.string().uuid(),
  recipientUserId: z.string().uuid(),
  type: z.nativeEnum(NotificationType),
  title: z.string(),
  message: z.string(),
  metadata: z.record(z.unknown()).nullable(),
  isRead: z.boolean(),
  createdAt: z.string(),
});
export type NotificationDto = z.infer<typeof NotificationSchema>;

export const SSEEventSchema = z.object({
  type: z.string(),
  data: z.unknown(),
});
export type SSEEventDto = z.infer<typeof SSEEventSchema>;
