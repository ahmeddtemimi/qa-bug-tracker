import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Integration tests share one SQLite file; run test files sequentially
    // so they cannot race on the same database.
    fileParallelism: false,
    testTimeout: 30_000,
  },
});
