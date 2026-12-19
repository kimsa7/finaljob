import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.mjs',
  },
  datasource: {
    // `prisma generate` runs at install time (CI/Render) before any DB env exists
    // and never connects — so the URL must be resolvable without throwing.
    // Real commands (migrate/seed/db execute) get MIGRATION_DATABASE_URL or
    // DATABASE_URL from the environment and fail loudly if neither is set.
    url:
      process.env.MIGRATION_DATABASE_URL ??
      process.env.DATABASE_URL ??
      'postgresql://generate:generate@localhost:5432/generate',
    shadowDatabaseUrl:
      process.env.SHADOW_DATABASE_URL ?? 'postgresql://job1838:job1838_dev@localhost:5432/postgres',
  },
});
