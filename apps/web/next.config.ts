import type { NextConfig } from "next";

export default {
  // The Dockerfile copies this small build, which has only the packages the app uses.
  output: "standalone",
  // The rules for coding agents are in the root AGENTS.md; without these, next dev writes another one here.
  agentRules: false,
  // Six times maxFileSize in csv.ts: one column can fill all three sides, and an "ü" from an old Excel file takes two bytes here.
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: "12mb" } },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } } },
} satisfies NextConfig;
