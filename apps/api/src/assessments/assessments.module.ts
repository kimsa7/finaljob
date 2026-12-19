import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { AssessmentsController } from './assessments.controller.js';
import { CounselingController } from './counseling.controller.js';
import { AssessmentsService } from './assessments.service.js';
import { CounselingService } from './counseling.service.js';

/**
 * Module 07 — Assessment Engine (Phase 2): public instrument catalog,
 * consent-gated attempts with deterministic server-side scoring, RLS-isolated
 * results, specialist review/sign-off, and confidential counseling sessions.
 */
@Module({
  imports: [NotificationsModule],
  controllers: [AssessmentsController, CounselingController],
  providers: [AssessmentsService, CounselingService],
  exports: [AssessmentsService, CounselingService],
})
export class AssessmentsModule {}