"use client"

import { Grid2X2 } from "lucide-react"
import { PreviewOptions } from "@/components/preview-options"
import { cardBackgrounds, selectCardBackground, useCardBackground } from "@/lib/card-background"

export function BackgroundSwitcher() {
  const background = useCardBackground()

  return (
    <PreviewOptions
      className="background-widget"
      label="Background"
      panelLabel="Card background"
      icon={<Grid2X2 aria-hidden="true" />}
      name="card-background"
      options={cardBackgrounds}
      value={background}
      onSelect={selectCardBackground}
    />
  )
}
