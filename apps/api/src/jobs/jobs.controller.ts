import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { jobCreateInput, jobFilterQuery, type JobCreateInput, type JobFilterQuery } from '@job1838/contracts';
import { CurrentUser, Public, Roles } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import type { RequestUser } from '../common/request-types.js';
import { JobsService } from './jobs.service.js';

@ApiTags('jobs')
@Controller('jobs')
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  @Public()
  @Get()
  list(@Query(new ZodValidationPipe(jobFilterQuery)) filters: JobFilterQuery) {
    return this.jobs.list(filters);
  }

  @ApiBearerAuth()
  @Roles('EMPLOYER')
  @Get('mine')
  listMine(@CurrentUser() user: RequestUser) {
    return this.jobs.listMine(user);
  }

  @Public()
  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string) {
    return this.jobs.get(id);
  }

  @ApiBearerAuth()
  @Roles('EMPLOYER')
  @Post()
  create(@CurrentUser() user: RequestUser, @Body(new ZodValidationPipe(jobCreateInput)) input: JobCreateInput) {
    return this.jobs.create(user, input);
  }

  @ApiBearerAuth()
  @Roles('EMPLOYER')
  @Post(':id/publish')
  publish(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.jobs.publish(user, id);
  }
}
