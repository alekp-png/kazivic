import Image from "next/image"
import { useId } from "react"
import { undiscoveredCardbacks } from "@/lib/undiscovered-cardbacks"

const versionBase = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""
const packSparks = Array.from({ length: 14 }, (_, index) => index)
const inflationMapBounds = { x: -0.3, y: -0.3, width: 1.6, height: 1.6 }
// The strongest swell moves pixels by at most 26.62% along either axis.
const inflationBounds = { x: -0.275, y: -0.275, width: 1.55, height: 1.55 }

export function PackArtwork({
  preload = false,
  english = false,
  traceFrame = false,
  artwork = undiscoveredCardbacks[0].artwork,
}: {
  preload?: boolean
  english?: boolean
  traceFrame?: boolean
  artwork?: string
}) {
  return (
    <span className="pack-artwork" aria-hidden="true">
      <span className="pack-artwork-frame" />
      {traceFrame && (
        <svg className="pack-inner-stroke" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path pathLength="1" strokeDasharray="1 1" strokeDashoffset="1" d="M42 99.85H5.22A5.07 3.92 0 0 1 .15 95.93V4.07A5.07 3.92 0 0 1 5.22 .15H50" />
          <path pathLength="1" strokeDasharray="1 1" strokeDashoffset="1" d="M58 99.85H94.78A5.07 3.92 0 0 0 99.85 95.93V4.07A5.07 3.92 0 0 0 94.78 .15H50" />
        </svg>
      )}
      <span className="pack-artwork-logo">{english ? <>vidi<span>vic</span></> : <>види<span>виц</span></>}</span>
      <Image className="pack-artwork-star pack-artwork-star-top" src={`${versionBase}/cardbacks/star-top.webp`} alt="" width={205} height={215} />
      <Image className="pack-artwork-star pack-artwork-star-bottom" src={`${versionBase}/cardbacks/star-bottom.webp`} alt="" width={177} height={189} />
      <Image
        className="pack-artwork-face"
        src={`${versionBase}${artwork}`}
        alt=""
        width={768}
        height={768}
        preload={preload}
        draggable={false}
      />
      {traceFrame && (
        <span className="pack-artwork-face pack-artwork-tint" style={{ maskImage: `url(${versionBase}${artwork})` }} />
      )}
      <Image className="pack-artwork-ornament" src={`${versionBase}/cardbacks/ornament.svg`} alt="" width={88} height={40} />
      {traceFrame && ["star", "left-dot", "right-dot"].map((part) => (
        <span
          key={part}
          className="pack-artwork-ornament pack-ornament-accent"
          data-ornament-part={part}
          style={{ maskImage: `url(${versionBase}/cardbacks/ornament.svg)` }}
        />
      ))}
    </span>
  )
}

export function PackBurstArtwork({
  artwork,
  preload,
  rarityBurst = false,
  pressurePop = false,
}: {
  artwork?: string
  preload?: boolean
  rarityBurst?: boolean
  pressurePop?: boolean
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
                {...inflationMapBounds}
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
        <span className="pack-front">
          <span className="card-back pack-surface">
            <PackArtwork artwork={artwork} preload={preload} traceFrame={rarityBurst} />
            <span className="pack-seam" />
          </span>
          {rarityBurst && (
            <svg className="pack-outline-stroke" aria-hidden="true">
              <path pathLength="1" strokeDasharray="1 1" strokeDashoffset="1" />
              <path pathLength="1" strokeDasharray="1 1" strokeDashoffset="1" />
            </svg>
          )}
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
