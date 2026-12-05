import Image from "next/image"
import { Sparkle } from "lucide-react"

const versionBase = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""

export function PackArtwork({
  preload = false,
  english = false,
}: {
  preload?: boolean
  english?: boolean
}) {
  return (
    <>
      <span className="card-frame" aria-hidden="true" />
      <span className="card-top" aria-hidden="true">
        <Sparkle /> {english ? "KV" : "КВ"}
      </span>
      <Image
        className="card-art"
        src={`${versionBase}/card-smile.webp`}
        alt=""
        width={768}
        height={768}
        preload={preload}
        draggable={false}
      />
      <span className="card-label" aria-hidden="true">
        {english ? "kazhivic." : "каживиц."}
      </span>
      <span className="card-bottom" aria-hidden="true">
        <Sparkle /> {english ? "KV" : "КВ"}
      </span>
    </>
  )
}
