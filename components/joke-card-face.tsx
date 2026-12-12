"use client"

import { Quote, RotateCcw, Sparkle } from "lucide-react"
import Image from "next/image"
import { useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type Ref } from "react"
import { CardFaceQuote } from "@/components/card-face-quote"
import { Card, CardContent } from "@/components/ui/card"
import { useCardDesign } from "@/lib/card-design"
import { getRarityColor, useCardFaceStyle } from "@/lib/card-rarity"
import { readCatalog, readServerCatalog, subscribeCatalog } from "@/lib/joke-catalog"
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
  const copyRef = useRef<HTMLDivElement>(null)
  const [scrollable, setScrollable] = useState(false)
  const [hasMore, setHasMore] = useState(false)

  useLayoutEffect(() => {
    const copy = copyRef.current
    if (!copy) return
    const update = () => {
      const extraSpace = copy.dataset.scrollable && copy.closest("[data-centered-face]") ? 40 : 0
      const overflow = copy.scrollHeight - extraSpace > copy.clientHeight + 1
      setScrollable(overflow)
      setHasMore(overflow && copy.scrollTop + copy.clientHeight < copy.scrollHeight - 1)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(copy)
    Array.from(copy.children).forEach((child) => observer.observe(child))
    copy.addEventListener("scroll", update, { passive: true })
    return () => { observer.disconnect(); copy.removeEventListener("scroll", update) }
  }, [joke, quoteFace])

  return (
    <>
      <div ref={copyRef} className="joke-copy" data-scrollable={scrollable || undefined} tabIndex={scrollable ? 0 : undefined}>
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
      {hasMore && <span className="joke-scroll-fade" aria-hidden="true" />}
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
  const catalog = useSyncExternalStore(subscribeCatalog, readCatalog, readServerCatalog)
  const coloredStrokes = faceStyle === "colored"
  const quoteFace = faceStyle === "quote"
  const hasCenteredFace = quoteFace || (design === "v1" && Boolean(joke.centeredFace))

  if (catalog[joke.slug]?.tag === "Disabled" || catalog[joke.slug]?.deleted) return null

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
      {quoteFace && (
        <Image className="joke-rarity-icon" src={`${process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""}/card-rarities/${joke.rarity ?? "common"}.svg`} alt="" width={88} height={32} />
      )}
    </Card>
  )
}
