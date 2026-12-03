
import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Load local environment variables first
config({ path: ".env.local" });

// Load .env only for variables not already defined
config({ path: ".env", override: false });

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
