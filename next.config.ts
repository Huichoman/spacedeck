import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // AGENTS.md here is the project's working method. Left on, `next dev` appends its own blocks to it.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
