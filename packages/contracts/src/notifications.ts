import { z } from 'zod';
import { isoDateTime, paginationQuery, uuid } from './common.js';

export const NOTIFICATION_CHANNELS = ['EMAIL', 'SMS', 'IN_APP'] as const;
export const notificationChannelSchema = z.enum(NOTIFICATION_CHANNELS);
export type NotificationChannel = z.infer<typeof notificationChannelSchema>;

/** In-app notification as returned by the API (title/body rendered at dispatch). */
export const notificationSchema = z.object({
  id: uuid,
  channel: notificationChannelSchema,
  template: z.string(),
  title: z.string(),
  body: z.string(),
  readAt: isoDateTime.nullable(),
  createdAt: isoDateTime,
});
export type Notification = z.infer<typeof notificationSchema>;

export const notificationListQuery = paginationQuery.extend({
  unreadOnly: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});
export type NotificationListQuery = z.infer<typeof notificationListQuery>;

export const notificationIdParam = z.object({ id: uuid });