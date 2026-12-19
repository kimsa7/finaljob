import { Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import {
  notificationIdParam,
  notificationListQuery,
  type NotificationListQuery,
} from '@job1838/contracts';
import { CurrentUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import type { RequestUser } from '../common/request-types.js';
import { NotificationsService } from './notifications.service.js';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly service: NotificationsService) {}

  @Get()
  list(
    @CurrentUser() user: RequestUser,
    @Query(new ZodValidationPipe(notificationListQuery)) query: NotificationListQuery,
  ) {
    return this.service.list(user.id, query);
  }

  @Get('unread-count')
  async unreadCount(@CurrentUser() user: RequestUser) {
    return { count: await this.service.unreadCount(user.id) };
  }

  @Patch(':id/read')
  markRead(
    @CurrentUser() user: RequestUser,
    @Param(new ZodValidationPipe(notificationIdParam)) params: { id: string },
  ) {
    return this.service.markRead(user.id, params.id);
  }

  @Post('read-all')
  markAllRead(@CurrentUser() user: RequestUser) {
    return this.service.markAllRead(user.id);
  }
}