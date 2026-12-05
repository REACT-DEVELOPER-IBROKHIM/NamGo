import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Type-checks every <Link href> against the real routes
  typedRoutes: true,
  // The 3D models never change under the same name: a new version gets a new file name
  async headers() {
    return [
      {
        source: "/models/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  experimental: {
    // A Guide message can carry a 4 MB base64 PDF plus history; the default 1 MB would drop it
    serverActions: { bodySizeLimit: "5mb" },
  },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
};

export default nextConfig;
