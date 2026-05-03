import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/metadata/**/*": ["./data/**/*"],
    "/api/compose-caption/**/*": ["./assets/fonts/**/*"],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
