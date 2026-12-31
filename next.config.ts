import { execSync } from "node:child_process";
import type { NextConfig } from "next";
import pkg from "./package.json";

/** Keep this local: Next compiles this file to CommonJS and cannot require the TypeScript helper. */
function normaliseBasePath(value: string | undefined) {
  const trimmed = (value || "").trim().replace(/^\/+|\/+$/g, "");
  return trimmed ? `/${trimmed}` : "";
}

function commit() {
  if (process.env.APP_COMMIT) return process.env.APP_COMMIT;
  try {
    return execSync("git rev-parse --short HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
  } catch {
    return "unknown";
  }
}

const nextConfig: NextConfig = {
  // Empty locally, "/resolveops" on the server. Must be set for both build and start.
  basePath: normaliseBasePath(process.env.NEXT_PUBLIC_BASE_PATH),
  // Matches the nginx location, which ends in a slash.
  trailingSlash: true,
  poweredByHeader: false,
  devIndicators: false,
  images: { unoptimized: true },
  serverExternalPackages: ["node:sqlite"],
  env: { APP_VERSION: pkg.version, APP_BUILD_COMMIT: commit() },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
