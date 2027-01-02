import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["**/*.test.ts"],
    // tests/db needs the local stack and runs apart, with `npm run test:db`.
    exclude: ["node_modules/**", ".next/**", ".amplify/**", "tests/db/**"],
  },
});
