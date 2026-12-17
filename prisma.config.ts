import { defineConfig, env } from "prisma/config";

// Prisma 7 does not load .env automatically
try {
  process.loadEnvFile();
} catch {
  // no .env file: rely on real environment variables
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("POSTGRESQL_DATABASE_URL"),
  },
});
