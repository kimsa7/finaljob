import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { applyInput, transitionInput, type ApplyInput, type TransitionInput } from '@job1838/contracts';
import { CurrentUser, Roles } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import type { RequestUser } from '../common/request-types.js';
import { ApplicationsService } from './applications.service.js';

@ApiTags('applications')
@ApiBearerAuth()
@Controller('applications')
export class ApplicationsController {
  constructor(private readonly applications: ApplicationsService) {}

  @Roles('CANDIDATE', 'STUDENT')
  @Post()
  apply(@CurrentUser() user: RequestUser, @Body(new ZodValidationPipe(applyInput)) input: ApplyInput) {
    return this.applications.apply(user.id, input);
  }

  @Roles('CANDIDATE', 'STUDENT')
  @Get()
  listMine(@CurrentUser() user: RequestUser) {
    return this.applications.listMine(user.id);
  }

  @Roles('EMPLOYER', 'SPECIALIST', 'HR', 'DEPARTMENT_ADMIN')
  @Get('job/:jobId')
  listForJob(@CurrentUser() user: RequestUser, @Param('jobId', ParseUUIDPipe) jobId: string) {
    return this.applications.listForJob(user, jobId);
  }

  @Roles('EMPLOYER', 'SPECIALIST', 'HR', 'DEPARTMENT_ADMIN')
  @Get(':id/resume')
  getResume(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.applications.getResumeForApplication(user, id);
  }

  @Roles('EMPLOYER', 'SPECIALIST', 'HR', 'DEPARTMENT_ADMIN', 'CANDIDATE', 'STUDENT')
  @Post(':id/transition')
  transition(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(transitionInput)) input: TransitionInput,
  ) {
    return this.applications.transition(user, id, input);
  }
}
