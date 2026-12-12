"use client"

import { Clapperboard } from "lucide-react"
import { PreviewOptions } from "@/components/preview-options"
import { buttonVariants } from "@/components/ui/button"
import { lineLoads, selectLineLoad, useLineLoad } from "@/lib/line-load"
import { selectSwellingEase, swellingEases, useSwellingEase } from "@/lib/swelling-ease"
import {
  cardAnimations,
  selectCardAnimation,
  useCardAnimation,
} from "@/lib/card-animation"

export function CardAnimationSwitcher() {
  const animation = useCardAnimation()
  const lineLoad = useLineLoad()
  const swellingEase = useSwellingEase()

  return (
    <PreviewOptions
      className="card-animation-widget"
      label="Card Animation"
      panelLabel="Card opening animation"
      icon={<Clapperboard aria-hidden="true" />}
      name="card-opening-animation"
      options={cardAnimations}
      value={animation}
      onSelect={selectCardAnimation}
      afterOptions={(open) => (
        <>
          <div className="line-load-options" role="group" aria-label="Line Load">
            <span>Line Load</span>
            {lineLoads.map(({ id, label }) => (
              <label key={id} title={label} className={buttonVariants({
                size: "sm",
                variant: lineLoad === id ? "secondary" : "ghost",
                className: "preview-option",
              })}>
                <input className="sr-only" type="radio" name="line-load" value={id}
                  checked={lineLoad === id} tabIndex={open ? undefined : -1}
                  onChange={() => selectLineLoad(id)}
                />
                {id}<span className="sr-only"> {label}</span>
              </label>
            ))}
          </div>
          <div className="line-load-options swelling-ease-options" role="group" aria-label="Swelling Ease for v5 and v8">
            <span>Swelling Ease</span>
            {swellingEases.map(({ id, label }) => (
              <label key={id} className={buttonVariants({
                size: "sm",
                variant: swellingEase === id ? "secondary" : "ghost",
                className: "preview-option",
              })}>
                <input className="sr-only" type="radio" name="swelling-ease" value={id}
                  checked={swellingEase === id} tabIndex={open ? undefined : -1}
                  onChange={() => selectSwellingEase(id)}
                />
                {label}
              </label>
            ))}
          </div>
        </>
      )}
    />
  )
}
