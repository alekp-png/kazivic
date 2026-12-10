"use client"

import { Box } from "lucide-react"
import { PackArtwork } from "@/components/pack-artwork"
import { PreviewWidget } from "@/components/version-switcher"
import { setCardTilt, tiltAxes, tiltLimit, useCardTilt } from "@/lib/card-tilt"

const axisLabels = {
  x: "X · Up / down",
  y: "Y · Left / right",
  z: "Z · Spin",
}

export function CardTiltWidget() {
  const tilt = useCardTilt()

  return (
    <PreviewWidget
      className="card-tilt-widget"
      label="Card Tilt"
      panelLabel="v6 and v7 rotation angles"
      icon={<Box aria-hidden="true" />}
    >
      {(open) => (
        <div className="card-tilt-controls" lang="en">
          <div className="card-tilt-sliders">
            {tiltAxes.map((axis) => (
              <label key={axis}>
                <span>{axisLabels[axis]}</span>
                <span aria-hidden="true">{tilt[axis]}°</span>
                <input
                  type="range"
                  min={-tiltLimit}
                  max={tiltLimit}
                  step={1}
                  value={tilt[axis]}
                  aria-valuetext={`${tilt[axis]} degrees`}
                  tabIndex={open ? undefined : -1}
                  onChange={(event) => setCardTilt(axis, event.currentTarget.valueAsNumber)}
                />
              </label>
            ))}
          </div>
          <div className="card-tilt-preview" aria-hidden="true">
            <div
              className="card-back card-face archive-card"
              style={{ transform: `rotateZ(${tilt.z}deg) rotateY(${tilt.y}deg) rotateX(${tilt.x}deg)` }}
            >
              <PackArtwork />
            </div>
          </div>
        </div>
      )}
    </PreviewWidget>
  )
}
