"use client"

import { Spline } from "lucide-react"
import { PreviewOptions } from "@/components/preview-options"
import { selectStrokeEasing, strokeEasings, useStrokeEasing } from "@/lib/stroke-easing"

export function StrokeEasingSwitcher() {
  const easing = useStrokeEasing()

  return (
    <PreviewOptions
      className="stroke-easing-widget"
      label="Stroke Easing"
      panelLabel="Stroke easing"
      icon={<Spline aria-hidden="true" />}
      name="stroke-easing"
      options={strokeEasings}
      value={easing}
      onSelect={selectStrokeEasing}
    />
  )
}
