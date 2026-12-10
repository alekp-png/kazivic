import Image from "next/image"
import { Sparkle } from "lucide-react"
import { useId } from "react"
import { undiscoveredCardbacks } from "@/lib/undiscovered-cardbacks"

const versionBase = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""
const packSparks = Array.from({ length: 14 }, (_, index) => index)
const inflationBounds = { x: -0.3, y: -0.3, width: 1.6, height: 1.6 }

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

function RarityTrace({ glow = false }: { glow?: boolean }) {
  return (
    <svg className={glow ? "pack-rarity-trace pack-rarity-glow" : "pack-rarity-trace"} viewBox="0 0 100 125" aria-hidden="true">
      <path pathLength="1" d="M50 124.5H6Q.5 124.5 .5 119V6Q.5 .5 6 .5H50" />
      <path pathLength="1" d="M50 124.5H94Q99.5 124.5 99.5 119V6Q99.5 .5 94 .5H50" />
    </svg>
  )
}

export function PackBurstArtwork({
  artwork,
  preload,
  rarityBurst = false,
  pressurePop = false,
  outerGlow = false,
}: {
  artwork?: string
  preload?: boolean
  rarityBurst?: boolean
  pressurePop?: boolean
  outerGlow?: boolean
}) {
  const inflationId = useId()

  return (
    <>
      {pressurePop && (
        <svg className="pack-inflation-filter" width="0" height="0" aria-hidden="true">
          <defs>
            <filter
              id={inflationId}
              {...inflationBounds}
              primitiveUnits="objectBoundingBox"
              colorInterpolationFilters="sRGB"
            >
              {/* Red bends the sides and green bends the top and bottom. The corners stay anchored. */}
              <feImage
                {...inflationBounds}
                href={`${versionBase}/pack-inflation-map.png`}
                preserveAspectRatio="none"
                result="pressure"
              />
              <feDisplacementMap
                {...inflationBounds}
                in="SourceGraphic"
                in2="pressure"
                scale="0"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}
      <span className="pack-halo" aria-hidden="true" />
      <span className="pack-shell" aria-hidden="true">
        <span className="pack-reverse" />
        <span className="pack-edge pack-edge-left" />
        <span className="pack-edge pack-edge-right" />
        <span className="pack-edge pack-edge-top" />
        <span className="pack-edge pack-edge-bottom" />
        {outerGlow && <RarityTrace glow />}
        <span className="card-back pack-surface">
          <PackArtwork artwork={artwork} preload={preload} />
          <span className="pack-seam" />
          {rarityBurst && <RarityTrace />}
        </span>
      </span>
      <span className="pack-fragments" aria-hidden="true">
        {(rarityBurst ? [0, 1, 2, 3, 4] : [0, 1, 2, 3]).map((piece) => (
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
