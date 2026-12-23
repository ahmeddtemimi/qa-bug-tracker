import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep Prisma client out of the server bundle so the native query engine
  // is loaded from node_modules at runtime.
  serverExternalPackages: ["@prisma/client", "prisma"],
};

export default nextConfig;
