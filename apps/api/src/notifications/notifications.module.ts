import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ConsoleEmailProvider,
  ConsoleSmsProvider,
  EMAIL_PROVIDER,
  KavenegarSmsProvider,
  SMS_PROVIDER,
  SmtpEmailProvider,
} from './channels.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsService } from './notifications.service.js';

/**
 * Module 16 — Notification (Email/SMS/In-app). Providers are config-selected:
 * console drivers in dev, SMTP/Kavenegar in production. Zero vendor lock-in.
 */
@Module({
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    {
      provide: EMAIL_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        config.get('SMTP_HOST') ? new SmtpEmailProvider(config) : new ConsoleEmailProvider(),
    },
    {
      provide: SMS_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        config.get('KAVENEGAR_API_KEY') ? new KavenegarSmsProvider(config) : new ConsoleSmsProvider(),
    },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}