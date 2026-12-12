import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "../../packages/api/auth-schema.ts",
  out: "./drizzle",
});
