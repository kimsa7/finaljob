import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  attemptStartInput,
  attemptSubmitInput,
  consentGrantInput,
  reviewInput,
  type AttemptStartInput,
  type AttemptSubmitInput,
  type ConsentGrantInput,
  type ReviewInput,
} from '@job1838/contracts';
import { CurrentUser, Public, Roles } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import type { RequestUser } from '../common/request-types.js';
import { AssessmentsService, STAFF_REVIEW_ROLES } from './assessments.service.js';

/**
 * NOTE: there is deliberately NO generic `/assessments/results` route —
 * psychological results are only reachable through the owner's own attempt
 * (acceptance scenario 10 asserts 404 for employers on that path).
 */
@ApiTags('assessments')
@ApiBearerAuth()
@Controller('assessments')
export class AssessmentsController {
  constructor(private readonly assessments: AssessmentsService) {}

  /* Public instrument catalog */

  @Public()
  @Get('instruments')
  listInstruments() {
    return this.assessments.listInstruments();
  }

  @Public()
  @Get('instruments/:id')
  getInstrument(@Param('id', ParseUUIDPipe) id: string) {
    return this.assessments.getInstrument(id);
  }

  /* Consent — any authenticated user, owner-only records */

  @Post('consents')
  grantConsent(@CurrentUser() user: RequestUser, @Body(new ZodValidationPipe(consentGrantInput)) input: ConsentGrantInput) {
    return this.assessments.grantConsent(user, input);
  }

  @Get('consents')
  listConsents(@CurrentUser() user: RequestUser) {
    return this.assessments.listConsents(user);
  }

  @HttpCode(204)
  @Delete('consents/:id')
  async revokeConsent(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.assessments.revokeConsent(user, id);
  }

  /* Candidate attempt lifecycle */

  @Roles('CANDIDATE', 'STUDENT')
  @Post('attempts')
  startAttempt(@CurrentUser() user: RequestUser, @Body(new ZodValidationPipe(attemptStartInput)) input: AttemptStartInput) {
    return this.assessments.startAttempt(user, input);
  }

  @Roles('CANDIDATE', 'STUDENT')
  @Get('attempts')
  listAttempts(@CurrentUser() user: RequestUser) {
    return this.assessments.listAttempts(user);
  }

  @Roles('CANDIDATE', 'STUDENT')
  @Get('attempts/:id')
  getAttempt(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.assessments.getAttempt(user, id);
  }

  @Roles('CANDIDATE', 'STUDENT')
  @Post('attempts/:id/submit')
  submitAttempt(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(attemptSubmitInput)) input: AttemptSubmitInput,
  ) {
    return this.assessments.submitAttempt(user, id, input);
  }

  @Roles('CANDIDATE', 'STUDENT')
  @HttpCode(204)
  @Delete('attempts/:id')
  async deleteAttempt(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.assessments.deleteAttempt(user, id);
  }

  /* Specialist review & sign-off (human-in-the-loop, scenario 3) */

  @Roles(...STAFF_REVIEW_ROLES)
  @Get('reviews')
  listPendingReviews(@CurrentUser() user: RequestUser) {
    return this.assessments.listPendingReviews(user);
  }

  @Roles(...STAFF_REVIEW_ROLES)
  @Post('attempts/:id/review')
  reviewAttempt(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(reviewInput)) input: ReviewInput,
  ) {
    return this.assessments.reviewAttempt(user, id, input);
  }
}