import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Type-checks every <Link href> against the real routes
  typedRoutes: true,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
};

export default nextConfig;
