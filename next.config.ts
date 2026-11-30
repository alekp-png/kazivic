import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  output: "export",
  basePath: process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? "",
  trailingSlash: true,
  devIndicators: false,
  images: { unoptimized: true },
}

export default nextConfig
