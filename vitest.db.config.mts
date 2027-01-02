import { defineConfig } from "vitest/config";

// The policy tests talk to the local stack: start it with `aws amplifygen3 local run` first.
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/db/**/*.test.ts"],
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
