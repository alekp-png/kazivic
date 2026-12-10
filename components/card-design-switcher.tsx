"use client"

import { Palette } from "lucide-react"
import { PreviewOptions } from "@/components/preview-options"
import { cardDesigns, selectCardDesign, useCardDesign } from "@/lib/card-design"

export function CardDesignSwitcher() {
  const design = useCardDesign()

  return (
    <PreviewOptions
      className="card-design-widget"
      label="Card Design"
      panelLabel="Revealed card style"
      icon={<Palette aria-hidden="true" />}
      name="revealed-card-design"
      options={cardDesigns}
      value={design}
      onSelect={selectCardDesign}
    />
  )
}
