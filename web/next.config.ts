import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-parse"],
  // Increase body size limit for file uploads (10MB)
  experimental: {
    // ...
  },
};

export default nextConfig;
