import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

export interface DbContext {
  userId: string;
  roles: readonly string[];
}

/**
 * Runtime connects as the non-owner `job1838_app` role so RLS applies.
 * Confidential tables fail closed unless a transaction sets the session
 * context via `withContext` (SET LOCAL app.current_user_id / app.current_roles).
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(config: ConfigService) {
    const connectionString = config.getOrThrow<string>('DATABASE_URL');
    super({ adapter: new PrismaPg({ connectionString }) });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  async withContext<T>(
    ctx: DbContext,
    fn: (tx: Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'>) => Promise<T>,
  ): Promise<T> {
    return this.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT set_config('app.current_user_id', ${ctx.userId}, true)`;
      await tx.$executeRaw`SELECT set_config('app.current_roles', ${ctx.roles.join(',')}, true)`;
      return fn(tx);
    });
  }
}
