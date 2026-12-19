import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  resumeCreateInput,
  resumeUpdateInput,
  type ResumeCreateInput,
  type ResumeUpdateInput,
} from '@job1838/contracts';
import { CurrentUser, Roles } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import type { RequestUser } from '../common/request-types.js';
import { ResumesService } from './resumes.service.js';

@ApiTags('resumes')
@ApiBearerAuth()
@Roles('CANDIDATE', 'STUDENT')
@Controller('resumes')
export class ResumesController {
  constructor(private readonly resumes: ResumesService) {}

  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.resumes.list(user.id);
  }

  @Post()
  create(@CurrentUser() user: RequestUser, @Body(new ZodValidationPipe(resumeCreateInput)) input: ResumeCreateInput) {
    return this.resumes.create(user.id, input);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(resumeUpdateInput)) input: ResumeUpdateInput,
  ) {
    return this.resumes.update(user.id, id, input);
  }

  @HttpCode(204)
  @Delete(':id')
  async remove(@CurrentUser() user: RequestUser, @Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.resumes.remove(user.id, id);
  }
}
