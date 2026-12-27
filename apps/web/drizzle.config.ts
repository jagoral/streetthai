import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: [
    "../../packages/api/auth-schema.ts",
    "../../packages/api/progress-schema.ts",
    "../../packages/entitlements/schema.ts",
  ],
  out: "./drizzle",
});
