"use client"

import { useLayoutEffect, useRef, type ReactNode } from "react"
import { CollectedCardArtwork, PackArtwork } from "@/components/pack-artwork"
import type { Joke } from "@/lib/jokes"

export function CollectionCardBack({
  artwork,
  collectible,
  origin,
  children,
}: {
  artwork: string
  collectible?: Joke["collectible"]
  origin: DOMRectReadOnly
  children?: ReactNode
}) {
  const flightRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const flight = flightRef.current
    if (!flight) return

    const destination = flight.getBoundingClientRect()
    const x =
      origin.left + origin.width / 2 - destination.left - destination.width / 2
    const y =
      origin.top + origin.height / 2 - destination.top - destination.height / 2
    const scale = origin.width / destination.width
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches
    const timing: KeyframeAnimationOptions = {
      duration: reduced ? 0 : 650,
      easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
    }
    const travel = flight.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(${scale})` },
        { transform: "none" },
      ],
      timing
    )
    return () => travel.cancel()
  }, [origin])

  return (
    <>
      <div className="collection-card-flight" ref={flightRef}>
        <div className={`card-face card-back collection-card-side${collectible ? " collected-card-back" : ""}`}>
          {collectible ? (
            <CollectedCardArtwork collectible={collectible} />
          ) : (
            <PackArtwork artwork={artwork} />
          )}
        </div>
      </div>
      {children && <div className="collection-card-actions">{children}</div>}
    </>
  )
}
