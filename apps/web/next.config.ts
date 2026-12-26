import type { NextConfig } from "next";

export default {
  // The rules for coding agents are in the root AGENTS.md; without these, next dev writes another one here.
  agentRules: false,
  experimental: { agentUpgrade: false },
} satisfies NextConfig;
