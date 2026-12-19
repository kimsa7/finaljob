import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  loginInput,
  mfaVerifyInput,
  refreshInput,
  registerInput,
  type LoginInput,
  type RefreshInput,
  type RegisterInput,
} from '@job1838/contracts';
import { AuthService } from './auth.service.js';
import { CurrentUser, Public } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import type { RequestUser } from '../common/request-types.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  register(@Body(new ZodValidationPipe(registerInput)) input: RegisterInput) {
    return this.auth.register(input);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(200)
  @Post('login')
  login(@Body(new ZodValidationPipe(loginInput)) input: LoginInput) {
    return this.auth.login(input);
  }

  @Public()
  @HttpCode(200)
  @Post('refresh')
  refresh(@Body(new ZodValidationPipe(refreshInput)) input: RefreshInput) {
    return this.auth.refresh(input.refreshToken);
  }

  @HttpCode(204)
  @Post('logout')
  async logout(
    @CurrentUser() user: RequestUser,
    @Body() body: { refreshToken?: string },
  ): Promise<void> {
    await this.auth.logout(user.id, body?.refreshToken);
  }

  @Post('mfa/enroll')
  mfaEnroll(@CurrentUser() user: RequestUser) {
    return this.auth.mfaEnroll(user.id);
  }

  @HttpCode(204)
  @Post('mfa/verify')
  async mfaVerify(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(mfaVerifyInput)) input: { totp: string },
  ): Promise<void> {
    await this.auth.mfaVerify(user.id, input.totp);
  }
}
