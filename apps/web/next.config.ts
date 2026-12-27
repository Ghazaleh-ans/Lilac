import type { NextConfig } from "next";

export default {
  // The rules for coding agents are in the root AGENTS.md; without these, next dev writes another one here.
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } } },
} satisfies NextConfig;
