import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  counselingCompleteInput,
  counselingRequestInput,
  counselingScheduleInput,
  type CounselingCompleteInput,
  type CounselingRequestInput,
  type CounselingScheduleInput,
} from '@job1838/contracts';
import { CurrentUser, Roles } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import type { RequestUser } from '../common/request-types.js';
import { CounselingService } from './counseling.service.js';

@ApiTags('counseling')
@ApiBearerAuth()
@Controller('assessments/counseling')
export class CounselingController {
  constructor(private readonly counseling: CounselingService) {}

  @Roles('CANDIDATE', 'STUDENT')
  @Post()
  request(@CurrentUser() user: RequestUser, @Body(new ZodValidationPipe(counselingRequestInput)) input: CounselingRequestInput) {
    return this.counseling.request(user, input);
  }

  @Roles('CANDIDATE', 'STUDENT')
  @Get()
  listMine(@CurrentUser() user: RequestUser) {
    return this.counseling.listMine(user);
  }

  @Roles('PSYCHOLOGIST', 'SPECIALIST', 'SUPER_ADMIN')
  @Get('queue')
  listQueue(@CurrentUser() user: RequestUser) {
    return this.counseling.listQueue(user);
  }

  @Roles('PSYCHOLOGIST', 'SPECIALIST', 'SUPER_ADMIN')
  @Post(':id/schedule')
  schedule(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(counselingScheduleInput)) input: CounselingScheduleInput,
  ) {
    return this.counseling.schedule(user, id, input);
  }

  @Roles('PSYCHOLOGIST', 'SPECIALIST', 'SUPER_ADMIN')
  @Post(':id/complete')
  complete(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(counselingCompleteInput)) input: CounselingCompleteInput,
  ) {
    return this.counseling.complete(user, id, input);
  }

  /** Candidate cancels their own open session; staff may cancel any open session. */
  @Post(':id/cancel')
  cancel(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.counseling.cancel(user, id);
  }
}