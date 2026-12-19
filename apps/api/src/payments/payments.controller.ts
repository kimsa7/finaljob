import { Body, Controller, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { paymentIntentInput, splitRuleInput, type PaymentIntentInput, type SplitRuleInput } from '@job1838/contracts';
import { CurrentUser, Public, RequireMfa, Roles } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe.js';
import type { RequestUser } from '../common/request-types.js';
import { PaymentsService } from './payments.service.js';

@ApiTags('payments')
@ApiBearerAuth()
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('intents')
  createIntent(
    @CurrentUser() user: RequestUser,
    @Body(new ZodValidationPipe(paymentIntentInput)) input: PaymentIntentInput,
  ) {
    return this.payments.createIntent(user.id, input);
  }

  /** Dev/mock gateway callback. Production adapters verify provider signatures here. */
  @Public()
  @HttpCode(200)
  @Post('confirm/:gatewayRef')
  confirm(@Param('gatewayRef') gatewayRef: string) {
    return this.payments.confirm(gatewayRef);
  }

  @Roles('FINANCE_MANAGER')
  @RequireMfa()
  @Get('split-rules')
  listSplitRules() {
    return this.payments.listSplitRules();
  }

  @Roles('FINANCE_MANAGER')
  @RequireMfa()
  @Put('split-rules')
  upsertSplitRule(@Body(new ZodValidationPipe(splitRuleInput)) input: SplitRuleInput) {
    return this.payments.upsertSplitRule(input);
  }
}
