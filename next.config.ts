import type { NextConfig } from "next"
import { PHASE_DEVELOPMENT_SERVER } from "next/constants"

const nextConfig: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? "",
  trailingSlash: true,
  devIndicators: false,
  images: { unoptimized: true },
}

export default function config(phase: string): NextConfig {
  if (
    phase !== PHASE_DEVELOPMENT_SERVER ||
    process.env.NEXT_PUBLIC_KAZIVIC_PREVIEW !== "true"
  ) {
    return nextConfig
  }

  const archive = "http://127.0.0.1:3002"
  return {
    ...nextConfig,
    output: undefined,
    async rewrites() {
      return [
        {
          source: "/_kazivic/versions.json",
          destination: `${archive}/_kazivic/versions.json`,
        },
        {
          source: "/versions/:version(v[1-9][0-9]*)",
          destination: `${archive}/versions/:version/index.html`,
        },
        {
          source: "/versions/:version(v[1-9][0-9]*)/:page((?:[^./]+/)*[^./]+)",
          destination: `${archive}/versions/:version/:page/index.html`,
        },
        {
          source: "/versions/:path*",
          destination: `${archive}/versions/:path*`,
        },
      ]
    },
  }
}
