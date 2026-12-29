import type { NextConfig } from "next";

export default {
  // The Dockerfile copies this small build, which has only the packages the app uses.
  output: "standalone",
  // The rules for coding agents are in the root AGENTS.md; without these, next dev writes another one here.
  agentRules: false,
  // Three times maxFileSize in csv.ts, and some room for the rest of the request.
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: "7mb" } },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } } },
} satisfies NextConfig;
