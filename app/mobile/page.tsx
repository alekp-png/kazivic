import type { Metadata } from "next"

import "./mobile.css"

export const metadata: Metadata = { title: "VidiVic · iPhone 14" }

export default function MobilePreviewPage() {
  const basePath = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""

  return (
    <main className="phone-preview">
      <div className="phone-preview-viewport">
        <div className="phone-preview-shell">
          <iframe
            className="phone-preview-screen"
            data-iphone-14-screen=""
            src={`${basePath}/`}
            title="VidiVic on iPhone 14"
            width={390}
            height={844}
          />
          <div className="phone-preview-notch" aria-hidden="true" />
          <div className="phone-preview-home-indicator" aria-hidden="true" />
        </div>
      </div>
    </main>
  )
}
