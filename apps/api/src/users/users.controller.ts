import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { updateProfileInput, type UpdateProfileInput } from '@job1838/contracts';
import { CurrentUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import type { RequestUser } from '../common/request-types.js';
import { UsersService } from './users.service.js';

@ApiTags('profile')
@ApiBearerAuth()
@Controller('me')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  getProfile(@CurrentUser() user: RequestUser) {
    return this.users.getProfile(user.id);
  }

  @Patch()
  updateProfile(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(updateProfileInput)) input: UpdateProfileInput,
  ) {
    return this.users.updateProfile(user.id, input);
  }
}
