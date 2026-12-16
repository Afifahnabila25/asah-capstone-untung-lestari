import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [{
      source: "/:path*",
      headers: [{key:"Content-Security-Policy",value:"frame-ancestors 'self' https://fe-capstone-three.vercel.app"}],
    }];
  },
};

export default nextConfig;
