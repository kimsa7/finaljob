import 'dotenv/config';
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.mjs',
  },
  datasource: {
    url: process.env.MIGRATION_DATABASE_URL ?? env('DATABASE_URL'),
    shadowDatabaseUrl:
      process.env.SHADOW_DATABASE_URL ?? 'postgresql://job1838:job1838_dev@localhost:5432/postgres',
  },
});
