import { Module } from '@nestjs/common';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { MockGateway, PAYMENT_GATEWAY } from './gateway.js';

@Module({
  controllers: [PaymentsController],
  providers: [PaymentsService, { provide: PAYMENT_GATEWAY, useClass: MockGateway }],
  exports: [PaymentsService],
})
export class PaymentsModule {}
