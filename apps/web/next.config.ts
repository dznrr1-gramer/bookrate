import type { NextConfig } from "next";

function getApiProxyOrigin() {
  const value = process.env.API_PROXY_TARGET;
  if (!value) {
    return undefined;
  }

  const url = new URL(value);
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error(
      "API_PROXY_TARGET must be an HTTP(S) origin without credentials, path, query, or fragment.",
    );
  }
  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("API_PROXY_TARGET must use HTTPS in production.");
  }

  return url.origin;
}

const apiProxyOrigin = getApiProxyOrigin();

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async rewrites() {
    return apiProxyOrigin
      ? [
          {
            source: "/api/v1/:path*",
            destination: `${apiProxyOrigin}/api/v1/:path*`,
          },
        ]
      : [];
  },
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
