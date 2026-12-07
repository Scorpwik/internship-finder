import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/planeta", destination: "/mapa", permanent: false },
      { source: "/lugares", destination: "/oportunidades", permanent: false },
      { source: "/pares", destination: "/oportunidades?vista=pares", permanent: false },
      { source: "/perfiles", destination: "/oportunidades?vista=perfiles", permanent: false },
    ]
  },
  allowedDevOrigins: ["127.0.0.1", "localhost"],
  cacheComponents: true,
  transpilePackages: ["react-globe.gl", "three", "three-globe"],
  partialPrefetching: true,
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
