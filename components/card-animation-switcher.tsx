"use client"

import { Clapperboard } from "lucide-react"
import { PreviewOptions } from "@/components/preview-options"
import {
  cardAnimations,
  selectCardAnimation,
  useCardAnimation,
} from "@/lib/card-animation"

export function CardAnimationSwitcher() {
  const animation = useCardAnimation()

  return (
    <PreviewOptions
      className="card-animation-widget"
      label="Card animation"
      panelLabel="Card opening animation"
      icon={<Clapperboard aria-hidden="true" />}
      name="card-opening-animation"
      options={cardAnimations}
      value={animation}
      onSelect={selectCardAnimation}
    />
  )
}
