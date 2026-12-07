import Image from "next/image"
import { Sparkle } from "lucide-react"
import type { Joke } from "@/lib/jokes"
import { undiscoveredCardbacks } from "@/lib/undiscovered-cardbacks"

const versionBase = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""
const packSparks = Array.from({ length: 14 }, (_, index) => index)

export function CollectedCardArtwork({
  collectible,
}: {
  collectible: NonNullable<Joke["collectible"]>
}) {
  return (
    <span className="collected-artwork" aria-hidden="true">
      <Image
        className="collected-image"
        src={`${versionBase}${collectible.artwork}`}
        alt=""
        width={624}
        height={780}
        loading="eager"
        draggable={false}
      />
      <span className="collected-title">{collectible.title}</span>
    </span>
  )
}

export function PackArtwork({
  preload = false,
  english = false,
  artwork = undiscoveredCardbacks[0].artwork,
}: {
  preload?: boolean
  english?: boolean
  artwork?: string
}) {
  return (
    <>
      <span className="card-frame" aria-hidden="true" />
      <span className="card-top" aria-hidden="true">
        <Sparkle /> {english ? "KV" : "КВ"}
      </span>
      <Image
        className="card-art"
        src={`${versionBase}${artwork}`}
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

export function PackBurstArtwork({
  artwork,
  preload,
}: {
  artwork?: string
  preload?: boolean
}) {
  return (
    <>
      <span className="pack-halo" aria-hidden="true" />
      <span className="pack-shell" aria-hidden="true">
        <span className="pack-reverse" />
        <span className="pack-edge pack-edge-left" />
        <span className="pack-edge pack-edge-right" />
        <span className="pack-edge pack-edge-top" />
        <span className="pack-edge pack-edge-bottom" />
        <span className="card-back pack-surface">
          <PackArtwork artwork={artwork} preload={preload} />
          <span className="pack-seam" />
        </span>
      </span>
      <span className="pack-fragments" aria-hidden="true">
        {[0, 1, 2, 3].map((piece) => (
          <span className="card-back pack-piece" key={piece}>
            <PackArtwork artwork={artwork} />
          </span>
        ))}
      </span>
      <span className="pack-burst-light" aria-hidden="true" />
      {packSparks.map((spark) => (
        <span className="pack-spark" key={spark} aria-hidden="true" />
      ))}
    </>
  )
}
