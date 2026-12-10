"use client"

import { Quote, RotateCcw, Sparkle } from "lucide-react"
import type { CSSProperties, Ref } from "react"
import { CardFaceQuote } from "@/components/card-face-quote"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { useCardDesign } from "@/lib/card-design"
import { getRarityColor, useCardFaceStyle } from "@/lib/card-rarity"
import type { Joke } from "@/lib/jokes"

function JokeCopy({
  joke,
  focusRef,
  withOrnaments,
  quoteFace,
}: {
  joke: Joke
  focusRef?: Ref<HTMLParagraphElement>
  withOrnaments: boolean
  quoteFace: boolean
}) {
  return (
    <>
      {withOrnaments && (
        <div className="joke-tags">
          <Badge variant="secondary">{joke.category}</Badge>
          {joke.warning && joke.warning !== joke.category && (
            <Badge variant="destructive">{joke.warning}</Badge>
          )}
        </div>
      )}
      <div className="joke-copy">
        {quoteFace ? <CardFaceQuote /> : withOrnaments && <Quote className="joke-quote" aria-hidden="true" />}
        {joke.lines.map((line, index) => (
          <p
            key={index}
            ref={index === 0 ? focusRef : undefined}
            tabIndex={focusRef && index === 0 ? -1 : undefined}
          >
            {line}
          </p>
        ))}
      </div>
    </>
  )
}

export function JokeCardFace({
  joke,
  className = "",
  actionLabel,
  onAction,
  disabled,
  hidden,
  focusRef,
  testId,
}: {
  joke: Joke
  className?: string
  actionLabel?: string
  onAction?: () => void
  disabled?: boolean
  hidden?: boolean
  focusRef?: Ref<HTMLParagraphElement>
  testId?: string
}) {
  const design = useCardDesign()
  const faceStyle = useCardFaceStyle()
  const coloredStrokes = faceStyle === "colored"
  const quoteFace = faceStyle === "quote"
  const hasCenteredFace = design === "v1" && Boolean(joke.centeredFace)

  return (
    <Card
      className={`card-face joke-card ${className}`}
      data-card-design={design}
      data-card-quote={quoteFace || undefined}
      data-rarity-stroke={coloredStrokes || undefined}
      style={coloredStrokes ? { "--rarity-stroke": getRarityColor(joke.rarity) } as CSSProperties : undefined}
      data-centered-face={hasCenteredFace || undefined}
      data-testid={testId}
      aria-hidden={hidden || undefined}
    >
      {actionLabel && (
        <button
          type="button"
          className="card-close"
          aria-label={actionLabel}
          disabled={disabled}
          onClick={onAction}
        >
          {!hasCenteredFace && <RotateCcw aria-hidden="true" />}
        </button>
      )}
      {!hasCenteredFace && (
        <Sparkle className="joke-ornament" aria-hidden="true" />
      )}
      <CardContent>
        <JokeCopy
          joke={joke}
          focusRef={focusRef}
          withOrnaments={!hasCenteredFace}
          quoteFace={quoteFace}
        />
      </CardContent>
    </Card>
  )
}
