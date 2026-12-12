"use client"

import { Tabs } from "@base-ui/react/tabs"
import Image from "next/image"
import gsap from "gsap"
import {
  Clock3,
  Copy,
  Layers,
  Link2,
  PenLine,
  Pause,
  Play,
  Quote,
  RotateCcw,
  Sparkle,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react"
import {
  Fragment,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react"
import {
  animateCaptionWord,
  animateCardWindup,
  type CaptionMotion,
  revealSpeed,
} from "@/components/joke-motion"
import { PackArtwork } from "@/components/pack-artwork"
import { selectSiteFont, siteFonts, useSiteFont } from "@/components/site-font"
import { CardFaceQuote } from "@/components/card-face-quote"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { undiscoveredCardbacks } from "@/lib/undiscovered-cardbacks"
import { cardFaceStyles, cardRarities, commonRarityColor, selectCardFaceStyle, useCardFaceStyle } from "@/lib/card-rarity"

const sections = [
  ["colors", "Colors"],
  ["spacing", "Spacing"],
  ["type", "Typography"],
  ["buttons", "Buttons"],
  ["icons", "Icons"],
  ["cards", "Cards & badges"],
  ["card-faces", "Card Faces"],
  ["cardbacks-undiscovered", "Cardbacks Undiscovered"],
  ["motion", "Animations"],
] as const

const palette = [
  ["background", "Background"],
  ["foreground", "Foreground"],
  ["card", "Cards"],
  ["popover", "Popovers"],
  ["primary", "Primary action"],
  ["secondary", "Secondary action"],
  ["muted", "Muted surface"],
  ["muted-foreground", "Muted text"],
  ["accent", "Interactive surface"],
  ["border", "Border"],
  ["input", "Input border"],
  ["ring", "Focus ring"],
  ["destructive", "Destructive"],
  ["caption-opening", "Opening word"],
  ["caption-accent", "Punchline"],
] as const

const spacing = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16]

const typeSamples = [
  ["hero", "Display heading", "64 px · 700", "Open a joke."],
  ["heading", "Section heading", "40 px · 700", "Jokes"],
  ["wordmark", "Wordmark", "24 px · 700", "kazhivic."],
  ["joke", "Card copy", "18 px · 400", "Know a better one? Tell it."],
  ["detail", "Labels and navigation", "14 px · 700", "Daily joke"],
  ["mono", "Code values", "Geist Mono", "--spacing: 0.25rem"],
] as const

const buttons = [
  ["default", "Primary", "Save"],
  ["outline", "Outline", "Tell a joke"],
  ["secondary", "Secondary", "Replay"],
  ["ghost", "Ghost", "Skip"],
  ["destructive", "Destructive", "Delete"],
  ["link", "Link", "Open another card"],
] as const

const icons = [
  [Clock3, "Clock3", "Daily draw"],
  [Sparkle, "Sparkle", "Card ornament"],
  [Star, "Star", "Rating"],
  [Quote, "Quote", "Joke copy"],
  [Volume2, "Volume2", "Sound"],
  [VolumeX, "VolumeX", "Muted sound"],
  [RotateCcw, "RotateCcw", "Flip back"],
  [Link2, "Link2", "Share"],
  [PenLine, "PenLine", "Write a joke"],
  [Layers, "Layers", "Versions"],
] as const

function Colors() {
  const [status, setStatus] = useState("")
  async function copyColor(token: string) {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue(`--${token}`)
      .trim()
    try {
      await navigator.clipboard.writeText(value)
      setStatus(`Copied: --${token} · ${value}`)
    } catch {
      setStatus(`--${token}: ${value}`)
    }
  }

  return (
    <>
      <h2>Color palette</h2>
      <p className="design-description">
        The active dark theme. Click a swatch to copy its CSS color value.
      </p>
      <div className="design-color-grid">
        {palette.map(([token, label]) => (
          <button
            className="design-swatch"
            key={token}
            type="button"
            onClick={() => void copyColor(token)}
            aria-label={`Copy color: ${label}`}
          >
            <span
              className="design-color-sample"
              style={{ background: `var(--${token})` }}
            />
            <span className="design-swatch-label">
              <strong>{label}</strong>
              <Copy aria-hidden="true" />
            </span>
            <code>--{token}</code>
          </button>
        ))}
      </div>
      <p className="design-feedback" role="status">
        {status}
      </p>
    </>
  )
}

function Spacing() {
  return (
    <>
      <h2>Spacing</h2>
      <p className="design-description">
        The spacing scale is based on a 4 px unit.
      </p>
      <ul className="design-space-list">
        {spacing.map((step) => (
          <li key={step}>
            <code>{step * 4} px</code>
            <span
              className="design-space-bar"
              style={{ "--design-step": step } as CSSProperties}
            />
            <code>{step} × 4</code>
          </li>
        ))}
      </ul>
    </>
  )
}

function Typography() {
  const font = useSiteFont()

  return (
    <>
      <h2>Typography</h2>
      <Tabs.Root value={font} onValueChange={selectSiteFont} className="design-font-tabs">
        <Tabs.List className="design-tabs" aria-label="Website font">
          {siteFonts.map(({ id, label }) => <Tabs.Tab key={id} value={id}>{label}</Tabs.Tab>)}
        </Tabs.List>
        {siteFonts.map(({ id, label }) => (
          <Tabs.Panel key={id} value={id}>
            <TypographyScale family={label} />
          </Tabs.Panel>
        ))}
      </Tabs.Root>
    </>
  )
}

function TypographyScale({ family }: { family: string }) {
  return (
    <>
      <p className="design-description">
        {family} with −1% letter spacing. Geist Mono for code values.
      </p>
      <ul className="design-type-list">
        {typeSamples.map(([role, label, size, text]) => (
          <li key={role}>
            <div className="design-type-meta">
              <strong>{label}</strong>
              <code>{size}</code>
            </div>
            <p className={`design-type-${role}`}>{text}</p>
          </li>
        ))}
      </ul>
      <h3 className="design-body-heading">Headlines</h3>
      {[64, 60, 56, 52, 48, 44, 40, 36, 32, 28, 24].map((size) => (
        <ul className="design-type-list design-type-group" key={size}>
          {([ ["Medium", 500], ["Semibold", 600], ["Bold", 700] ] as const).map(([weightName, weight]) => (
            <li key={`${size}-${weight}`}>
              <div className="design-type-meta">
                <strong>Headline {size} {weightName}</strong>
                <code>{size} px · {weight}</code>
              </div>
              <p className="design-type-headline-sample" style={{ fontSize: size, fontWeight: weight }}>Open a joke.</p>
            </li>
          ))}
        </ul>
      ))}
      <h3 className="design-body-heading">Body text</h3>
      {[14, 15, 16, 18, 20].map((size) => (
        <ul className="design-type-list design-type-group" key={size}>
          {([ ["Regular", 400], ["Medium", 500], ["Semibold", 600] ] as const).map(([weightName, weight]) => (
            <li key={`${size}-${weight}`}>
              <div className="design-type-meta">
                <strong>Body {size} {weightName}</strong>
                <code>{size} px · {weight}</code>
              </div>
              <p className="design-type-body" style={{ fontSize: size, fontWeight: weight }}>One card a day.</p>
            </li>
          ))}
        </ul>
      ))}
    </>
  )
}

function Buttons() {
  const [pressed, setPressed] = useState("")
  return (
    <>
      <h2>Buttons</h2>
      <p className="design-description">
        The shadcn button variants used in the app.
      </p>
      <div className="design-example-grid">
        {buttons.map(([variant, name, label]) => (
          <div className="design-example" key={variant}>
            <span>
              {name} <code>{variant}</code>
            </span>
            <Button variant={variant} onClick={() => setPressed(label)}>
              {label}
            </Button>
          </div>
        ))}
        <div className="design-example">
          <span>
            Icon <code>icon</code>
          </span>
          <Button
            variant="outline"
            size="icon"
            aria-label="Sound icon button example"
            onClick={() => setPressed("Sound")}
          >
            <Volume2 />
          </Button>
        </div>
        <div className="design-example">
          <span>
            Disabled <code>disabled</code>
          </span>
          <Button disabled>Save</Button>
        </div>
      </div>
      <p className="design-feedback" role="status">
        {pressed && `Pressed “${pressed}”.`}
      </p>
    </>
  )
}

function Icons() {
  return (
    <>
      <h2>Icons</h2>
      <p className="design-description">The Lucide icons used in the app.</p>
      <ul className="design-icon-grid">
        {icons.map(([Icon, name, label]) => (
          <li key={name}>
            <Icon aria-hidden="true" />
            <strong>{label}</strong>
            <code>{name}</code>
          </li>
        ))}
      </ul>
    </>
  )
}

function Cards() {
  const faceStyle = useCardFaceStyle()
  const coloredStrokes = faceStyle === "colored"
  const quoteFace = faceStyle === "quote"

  return (
    <>
      <h2>Cards & badges</h2>
      <div className="design-card-examples">
        <figure>
          <div className="card-face card-back">
            <PackArtwork english />
          </div>
          <figcaption>Face-down card</figcaption>
        </figure>
        <figure>
          <Card
            className="card-face joke-card"
            data-card-quote={quoteFace || undefined}
            data-rarity-stroke={coloredStrokes || undefined}
            style={coloredStrokes ? { "--rarity-stroke": commonRarityColor } as CSSProperties : undefined}
          >
            <Sparkle className="joke-ornament" aria-hidden="true" />
            <CardContent>
              <div className="joke-tags">
                <Badge variant="secondary">Wordplay</Badge>
              </div>
              <div className="joke-copy">
                {quoteFace ? <CardFaceQuote /> : <Quote className="joke-quote" aria-hidden="true" />}
                <p>Why are there no parties on Mars?</p>
                <p>Because there’s no atmosphere.</p>
              </div>
            </CardContent>
          </Card>
          <figcaption>Revealed card</figcaption>
        </figure>
      </div>
      <ul className="design-badges" aria-label="Badge examples">
        <li>
          <Badge variant="secondary">Dialect</Badge>
        </li>
        <li>
          <Badge variant="secondary">Classic</Badge>
        </li>
        <li>
          <Badge variant="destructive">Dark humor</Badge>
        </li>
        <li>
          <Badge variant="destructive">18+</Badge>
        </li>
      </ul>
    </>
  )
}

const rarityAssets = `${process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""}/card-rarities`
const quoteRaritySample = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad"
const raritySample = `${quoteRaritySample} minim veniam, quis`

function CardFaces() {
  const faceStyle = useCardFaceStyle()
  const coloredStrokes = faceStyle === "colored"
  const quoteFace = faceStyle === "quote"

  return (
    <>
      <div className="design-rarity-heading">
        <h2>Card Faces</h2>
        <div className="nav design-face-options" role="group" aria-label="Card face style">
          {cardFaceStyles.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={faceStyle === id}
              onClick={() => selectCardFaceStyle(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <ul className="design-rarity-grid">
        {cardRarities.map(([rarity, label, color]) => (
          <li key={rarity}>
            <figure>
              <Card className="design-rarity-face" data-card-quote={quoteFace || undefined}>
                {quoteFace ? (
                  <div className="design-rarity-content"><CardFaceQuote /><p className="design-rarity-copy">{quoteRaritySample}</p></div>
                ) : coloredStrokes ? (
                  <span
                    className="design-rarity-frame design-rarity-frame-tinted"
                    aria-hidden="true"
                    style={{ backgroundColor: color, maskImage: `url(${rarityAssets}/frame.svg)` }}
                  />
                ) : (
                  <Image className="design-rarity-frame" src={`${rarityAssets}/frame.svg`} alt="" width={1152} height={1469} />
                )}
                {!quoteFace && <p className="design-rarity-copy">{raritySample}</p>}
                <Image className="design-rarity-icon" src={`${rarityAssets}/${rarity}.svg`} alt="" width={88} height={32} />
              </Card>
              <figcaption>{label}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </>
  )
}

function UndiscoveredCardbacks() {
  return (
    <>
      <h2>Cardbacks Undiscovered</h2>
      <ul className="design-cardback-grid">
        {undiscoveredCardbacks.map(({ artwork, label }) => (
          <li key={artwork}>
            <figure>
              <div className="card-face card-back">
                <PackArtwork artwork={artwork} />
              </div>
              <figcaption>{label}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </>
  )
}

const specimenWords =
  "тринското сонце полека ги огрева врвовите на Водно, додека градот под него сè уште тивко се буди. Низ".split(
    " "
  )
const specimenMotions: readonly CaptionMotion[] = [
  "cascade",
  "slide",
  "drop",
  "snap",
  "expand",
  "unfold-left",
  "flick",
  "tilt",
  "swing",
  "spring",
  "draw",
  "unfold",
  "snap",
  "bend",
  "swing-mirrored",
  "drop",
  "stamp",
  "cascade",
]

const motionGroups = [
  {
    id: "unfolds",
    title: "Side unfolds",
    effects: [
      ["unfold-left", "Left-side unfold"],
      ["unfold", "Right-side unfold"],
    ],
  },
  {
    id: "stretch",
    title: "Squash, stretch & bend",
    effects: [
      ["spring", "Squash and spring"],
      ["drop", "Stretch drop"],
      ["bend", "Elastic bend"],
    ],
  },
  {
    id: "pivots",
    title: "Swings & tilts",
    effects: [
      ["swing", "Pivot swing"],
      ["swing-mirrored", "Mirrored pivot swing"],
      ["tilt", "Tilt and recover"],
    ],
  },
  {
    id: "slides",
    title: "Slides & flicks",
    effects: [
      ["slide", "Slide and rebound"],
      ["snap", "Diagonal snap"],
      ["flick", "Corner flick"],
    ],
  },
  {
    id: "builds",
    title: "Builds & impacts",
    effects: [
      ["cascade", "Letter cascade"],
      ["draw", "Draw across"],
      ["expand", "Horizontal stretch"],
      ["stamp", "Stamp and rebound"],
    ],
  },
  {
    id: "longer-entrances",
    title: "Longer entrances",
    effects: [
      ["pendulum", "Pendulum settle"],
      ["slingshot", "Diagonal slingshot"],
      ["double-bounce", "Double bounce"],
    ],
  },
  {
    id: "accordions",
    title: "Accordion variations",
    effects: [
      ["accordion", "Accordion stretch"],
      ["accordion-left", "Left-anchored accordion"],
      ["accordion-right", "Right-anchored accordion"],
      ["accordion-double", "Double-pulse accordion"],
      ["accordion-vertical", "Vertical accordion"],
      ["accordion-vertical-mirrored", "Top-down vertical accordion"],
      ["accordion-creep", "Slow-build accordion"],
    ],
  },
] as const satisfies readonly {
  id: string
  title: string
  effects: readonly (readonly [CaptionMotion, string])[]
}[]

const motionEffects = motionGroups.flatMap<readonly [CaptionMotion, string]>(
  ({ effects }) => effects
)

function GlyphWord({ word }: { word: string }) {
  return (
    <span className="motion-word">
      {Array.from(word, (glyph, index) => (
        <span className="motion-glyph" key={index}>
          {glyph}
        </span>
      ))}
    </span>
  )
}

function TextMotion() {
  const examples = useRef<HTMLDivElement>(null)
  const caption = useRef<HTMLParagraphElement>(null)
  const timelines = useRef<gsap.core.Timeline[]>([])
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)

  useEffect(() => {
    const gallery = examples.current
    const paragraph = caption.current
    if (!gallery || !paragraph) return

    const media = gsap.matchMedia()
    media.add("(prefers-reduced-motion: no-preference)", () => {
      function loop() {
        // GSAP scales the repeat delay along with the animation.
        return gsap
          .timeline({
            repeat: -1,
            repeatDelay: revealSpeed,
            paused: pausedRef.current,
          })
          .timeScale(revealSpeed)
      }

      const samples = gallery.querySelectorAll(".motion-word")
      timelines.current = motionEffects.map(([motion], index) => {
        const timeline = loop()
        animateCaptionWord(timeline, samples[index], [0, motion], false)
        return timeline
      })

      const paragraphTimeline = loop()
      let cue = 0.12
      paragraph.querySelectorAll(".motion-word").forEach((word, index) => {
        animateCaptionWord(
          paragraphTimeline,
          word,
          [cue, specimenMotions[index % specimenMotions.length]],
          false
        )
        const text = specimenWords[index]
        cue += text.endsWith(".") ? 0.52 : text.endsWith(",") ? 0.32 : 0.23
      })
      timelines.current.push(paragraphTimeline)
      return () => {
        timelines.current = []
      }
    })
    return () => media.revert()
  }, [])

  function toggleLoops() {
    const next = !pausedRef.current
    pausedRef.current = next
    timelines.current.forEach((timeline) => timeline.paused(next))
    setPaused(next)
  }

  return (
    <>
      <div className="design-motion-heading">
        <p>Each effect loops with a one-second hold at rest.</p>
        <Button
          className="design-loop-toggle"
          variant="outline"
          size="sm"
          onClick={toggleLoops}
        >
          {paused ? <Play /> : <Pause />}{" "}
          {paused ? "Resume loops" : "Pause loops"}
        </Button>
      </div>
      <div className="design-motion-groups" ref={examples}>
        {motionGroups.map(({ id, title, effects }) => (
          <section key={id} aria-labelledby={`motion-group-${id}`}>
            <h3 id={`motion-group-${id}`} className="design-motion-group-title">
              {title}
            </h3>
            <ul
              className="design-motion-gallery"
              data-size={effects.length}
              style={
                { "--design-motion-columns": effects.length } as CSSProperties
              }
              aria-label={title}
            >
              {effects.map(([motion, label]) => (
                <li
                  className="design-motion-effect"
                  key={motion}
                  data-motion-effect={motion}
                >
                  <div className="motion-copy" data-voiced="true">
                    <GlyphWord word="texty" />
                  </div>
                  <p>{label}</p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="design-demo">
        <div className="design-demo-header">
          <h3>Word-by-word in context</h3>
        </div>
        <div className="design-demo-stage design-caption-demo">
          <p
            className="motion-copy design-specimen"
            data-voiced="true"
            lang="mk"
            ref={caption}
          >
            {specimenWords.map((word, index) => (
              <Fragment key={index}>
                {index > 0 && " "}
                <GlyphWord word={word} />
              </Fragment>
            ))}
          </p>
        </div>
      </section>
    </>
  )
}

function CardOpening() {
  const pack = useRef<HTMLDivElement>(null)
  const packTimeline = useRef<gsap.core.Timeline>(null)
  const [open, setOpen] = useState(false)

  useEffect(
    () => () => {
      packTimeline.current?.revert()
    },
    []
  )

  function playPack() {
    const node = pack.current
    if (!node) return
    packTimeline.current?.revert()
    setOpen(false)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpen(true)
      return
    }
    const timeline = gsap.timeline()
    packTimeline.current = timeline
    animateCardWindup(timeline, node)
    timeline
      .to(node, {
        rotateY: 90,
        scale: 0.9,
        y: -12,
        duration: 0.14,
        ease: "power3.in",
        onComplete: () => setOpen(true),
      })
      .fromTo(
        node,
        { rotateY: -90 },
        {
          rotateY: 0,
          scale: 1,
          y: 0,
          duration: 0.34,
          ease: "back.out(1.9)",
          immediateRender: false,
        }
      )
  }

  return (
    <section className="design-demo">
      <div className="design-demo-header">
        <h3>Card shake and flip</h3>
        <Button variant="outline" size="sm" onClick={playPack}>
          <Play /> Play card opening
        </Button>
      </div>
      <div className="design-demo-stage">
        <div className="design-pack-motion" ref={pack}>
          {open ? (
            <Card className="design-pack-result">
              <Sparkle aria-hidden="true" />
            </Card>
          ) : (
            <div className="card-face card-back">
              <PackArtwork english />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function Motion() {
  return (
    <>
      <h2>Animations</h2>
      <Tabs.Root defaultValue="card-opening" className="design-motion-tabs">
        <Tabs.List className="design-tabs" aria-label="Animation categories">
          <Tabs.Tab value="card-opening">Card opening</Tabs.Tab>
          <Tabs.Tab value="text-motion">Text motion</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel className="design-motion-panel" value="card-opening">
          <CardOpening />
        </Tabs.Panel>
        <Tabs.Panel className="design-motion-panel" value="text-motion">
          <TextMotion />
        </Tabs.Panel>
      </Tabs.Root>
    </>
  )
}

export function DesignSystem() {
  return (
    <Tabs.Root defaultValue="colors" className="design-system">
      <Tabs.List className="design-tabs" aria-label="Design system sections">
        {sections.map(([id, label]) => (
          <Tabs.Tab key={id} value={id}>
            {label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      <Tabs.Panel className="design-panel" value="colors">
        <Colors />
      </Tabs.Panel>
      <Tabs.Panel className="design-panel" value="spacing">
        <Spacing />
      </Tabs.Panel>
      <Tabs.Panel className="design-panel" value="type">
        <Typography />
      </Tabs.Panel>
      <Tabs.Panel className="design-panel" value="buttons">
        <Buttons />
      </Tabs.Panel>
      <Tabs.Panel className="design-panel" value="icons">
        <Icons />
      </Tabs.Panel>
      <Tabs.Panel className="design-panel" value="cards">
        <Cards />
      </Tabs.Panel>
      <Tabs.Panel className="design-panel" value="card-faces">
        <CardFaces />
      </Tabs.Panel>
      <Tabs.Panel className="design-panel" value="cardbacks-undiscovered">
        <UndiscoveredCardbacks />
      </Tabs.Panel>
      <Tabs.Panel className="design-panel" value="motion">
        <Motion />
      </Tabs.Panel>
    </Tabs.Root>
  )
}
