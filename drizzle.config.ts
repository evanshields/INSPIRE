import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // Use direct connection (not pooler) for migrations
    url: process.env.DIRECT_URL || process.env.DATABASE_URL!,
  },
});
