"use client"

import { useLayoutEffect, useRef, type ReactNode } from "react"

export function CollectionCardFlight({
  face,
  origin,
  children,
}: {
  face: ReactNode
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
        {face}
      </div>
      {children && <div className="collection-card-actions">{children}</div>}
    </>
  )
}
