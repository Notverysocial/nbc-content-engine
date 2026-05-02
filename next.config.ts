import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    "/api/metadata/**/*": ["./data/**/*"],
  },
};

export default nextConfig;
