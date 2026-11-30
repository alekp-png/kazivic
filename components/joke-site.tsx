"use client"

import gsap from "gsap"
import Image from "next/image"
import Link from "next/link"
import {
  Check, CircleHelp, Clock3, Layers3,
  Link2, LockKeyhole, PenLine, RotateCcw, Sparkle, Star, X,
} from "lucide-react"
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import {
  openDailyCard, rateJoke, readDraft, readGame, readServerGame, saveDraft, skopjeDay,
  subscribeGame, type Draft,
} from "@/lib/daily-game"
import { categories, jokes, type Joke } from "@/lib/jokes"

const emptyDraft: Draft = { title: "", text: "", category: "" }

export function JokeSite({ sharedJoke }: { sharedJoke?: Joke }) {
  const game = useSyncExternalStore(subscribeGame, readGame, readServerGame)
  const [day, setDay] = useState("")
  const [flipping, setFlipping] = useState(false)
  const [sharedOpen, setSharedOpen] = useState(false)
  const [panel, setPanel] = useState<"submit" | "joke" | null>(null)
  const [archiveJoke, setArchiveJoke] = useState<Joke | null>(null)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [status, setStatus] = useState("")
  const [panelStatus, setPanelStatus] = useState("")
  const [shareLink, setShareLink] = useState("")
  const flipRef = useRef<HTMLDivElement>(null)
  const jokeHeading = useRef<HTMLHeadingElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const opening = game.openings.find((entry) => entry.day === day)
  const visibleJoke = sharedJoke
    ? (sharedOpen ? sharedJoke : undefined)
    : jokes.find((entry) => entry.slug === opening?.slug)
  const archive = [...new Set(game.openings.map((entry) => entry.slug).reverse())]
    .flatMap((slug) => jokes.filter((entry) => entry.slug === slug))
  const points = Object.keys(game.ratings).length
  const canOpen = Boolean(sharedJoke || day) && !flipping && !visibleJoke

  useEffect(() => {
    const updateDay = () => setDay(skopjeDay())
    updateDay()
    const timer = window.setInterval(updateDay, 1000)
    window.addEventListener("focus", updateDay)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener("focus", updateDay)
      timeline.current?.kill()
    }
  }, [])

  useEffect(() => {
    if (panel && !dialog.current?.open) dialog.current?.showModal()
  }, [panel])

  function stopFlip() {
    timeline.current?.kill()
    timeline.current = null
    if (flipRef.current) gsap.set(flipRef.current, { clearProps: "transform,opacity" })
  }

  async function reveal() {
    try {
      if (sharedJoke) {
        setSharedOpen(true)
      } else {
        await openDailyCard()
        setDay(skopjeDay())
      }
    } catch {
      setStatus("Не успеа отворањето. Пробај пак.")
      return
    }
    window.requestAnimationFrame(() => jokeHeading.current?.focus({ preventScroll: true }))
  }

  function flipCard() {
    const node = flipRef.current
    if (!canOpen || !node) return
    setStatus("")
    setShareLink("")
    setFlipping(true)
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void reveal().finally(() => setFlipping(false))
      return
    }

    timeline.current = gsap.timeline().to(node, {
      rotateY: 90, scale: .96, duration: .28, ease: "power2.in",
      onComplete: () => {
        void reveal().finally(() => {
          if (!timeline.current) return
          timeline.current = gsap.timeline({
            onComplete: () => { stopFlip(); setFlipping(false) },
          }).fromTo(node, { rotateY: -90, scale: .96 }, { rotateY: 0, scale: 1, duration: .52, ease: "back.out(1.4)" })
        })
      },
    })
  }

  function skipFlip() {
    stopFlip()
    void reveal().finally(() => setFlipping(false))
  }

  async function vote(joke: Joke, value: number, inPanel: boolean) {
    const show = inPanel ? setPanelStatus : setStatus
    try {
      const previous = readGame().ratings[joke.slug]
      await rateJoke(joke.slug, value)
      show(previous ? "Оценката е зачувана." : "Оценката е зачувана. +1 поен")
    } catch {
      show("Оценката не се зачува. Пробај пак.")
    }
  }

  async function share(joke: Joke, inPanel: boolean) {
    const url = new URL(`/vic/${joke.slug}/`, window.location.origin).href
    try {
      await navigator.clipboard.writeText(url)
      setShareLink("")
      const show = inPanel ? setPanelStatus : setStatus
      show("Линкот е копиран.")
    } catch {
      setShareLink(url)
    }
  }

  function openPanel(type: "submit" | "joke", joke?: Joke) {
    returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setPanelStatus("")
    setShareLink("")
    setArchiveJoke(joke ?? null)
    if (type === "submit") setDraft(readDraft() ?? emptyDraft)
    setPanel(type)
  }

  function closePanel() {
    setPanel(null)
    setPanelStatus("")
    setShareLink("")
    returnFocus.current?.focus()
  }

  function submitDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = draft.title.trim()
    const text = draft.text.trim()
    if (!title || !text || !categories.some((category) => category === draft.category)) {
      setPanelStatus("Пополнете ги насловот, вицот и категоријата.")
      return
    }
    setPanelStatus(saveDraft({ ...draft, title, text }) ? "Нацртот е зачуван на овој уред." : "Прелистувачот не дозволи зачувување.")
  }

  function jokeCopy(joke: Joke, focusHeading = false) {
    return (
      <>
        <div className="joke-tags">
          <span>{joke.category}</span>
          {joke.warning && joke.warning !== joke.category && <span className="content-warning">{joke.warning}</span>}
        </div>
        <h2 ref={focusHeading ? jokeHeading : undefined} tabIndex={focusHeading ? -1 : undefined}>{joke.title}</h2>
        <div className="joke-copy">
          {joke.lines.map((line, index) => <p key={index}>{line}</p>)}
        </div>
      </>
    )
  }

  function actions(joke: Joke, inPanel = false) {
    const rating = game.ratings[joke.slug] ?? 0
    return (
      <>
        <div className="joke-actions">
          <div className="stars" role="group" aria-label="Оцени го вицот">
            {[1, 2, 3, 4, 5].map((value) => (
              <Button
                type="button"
                key={value}
                variant="ghost"
                size="icon"
                className={value <= rating ? "star selected" : "star"}
                aria-label={value === 1 ? "1 ѕвезда" : `${value} ѕвезди`}
                aria-pressed={value === rating}
                onClick={() => void vote(joke, value, inPanel)}
              ><Star /></Button>
            ))}
          </div>
          <Button type="button" variant="outline" size="icon" className="share-button" aria-label="Копирај линк до вицот" onClick={() => void share(joke, inPanel)}>
            <Link2 />
          </Button>
        </div>
        {shareLink && (!panel || inPanel) && (
          <input className="share-link" aria-label="Линк до вицот" value={shareLink} readOnly onFocus={(event) => event.target.select()} />
        )}
      </>
    )
  }

  return (
    <>
      <a className="skip-link" href="#main">Прескокни до вицот</a>
      <header className="site-header shell">
        <Link href="/" className="wordmark" aria-label="Кажи виц, почетна">кажи<span>виц</span><b>.</b></Link>
        <nav aria-label="Главна навигација" className="nav">
          <Link href="/" aria-current={sharedJoke ? undefined : "page"}>Дневен виц</Link>
          <Link href="/#shtek">Штек</Link>
        </nav>
        <Button type="button" variant="outline" className="header-button" onClick={() => openPanel("submit")} aria-label="Кажи виц">
          <PenLine /> <span>Кажи виц</span>
        </Button>
      </header>

      <main id="main" className="shell">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-content">
            <span className="eyebrow"><span aria-hidden="true" /> {sharedJoke ? "СПОДЕЛЕН ВИЦ" : "ДНЕВЕН ВИЦ"}</span>
            <h1 id="hero-title">{sharedJoke ? "Ти пратија" : "Отвори"} <em>виц.</em></h1>
            <p className="hero-description">{sharedJoke ? "Преврти ја картата да видиш што ти пратиле." : "Една карта на ден. Преврти ја и види што ти се паднало."}</p>
            <div className="hero-actions">
              {visibleJoke && (
                <Link className="main-button" href={sharedJoke ? "/" : "#shtek"}>{sharedJoke ? "Мојот дневен виц" : "Отвори го штекот"}</Link>
              )}
              {!visibleJoke && (
                <Button type="button" className="main-button" onClick={flipCard} disabled={!canOpen}>
                  <RotateCcw /> Преврти ја картата
                </Button>
              )}
              {flipping && <button type="button" className="plain-link" onClick={skipFlip}>Прескокни</button>}
            </div>
            {!sharedJoke && <p className="next-card"><Clock3 /> Нова карта на полноќ</p>}
          </div>

          <div className="hero-stage">
            <span className="stage-grid" aria-hidden="true" />
            <span className="orbit orbit-one" aria-hidden="true" />
            <span className="orbit orbit-two" aria-hidden="true" />
            <Sparkle className="stage-star" aria-hidden="true" />
            <div className={visibleJoke ? "deck has-joke" : "deck"}>
              <div className="card-motion" ref={flipRef}>
                {visibleJoke ? (
                  <article className="card-face joke-card" data-testid="revealed-card">
                    {jokeCopy(visibleJoke, true)}
                    {!sharedJoke && <>{actions(visibleJoke)}<button type="button" className="plain-link add-after-reveal" onClick={() => openPanel("submit")}>Знаеш појак? Кажи го.</button></>}
                  </article>
                ) : (
                  <button type="button" className="card-face card-back" disabled={!canOpen} aria-label="Отвори ја картата" onClick={flipCard}>
                    <span className="card-frame" aria-hidden="true" />
                    <span className="card-top" aria-hidden="true"><Sparkle /> КВ</span>
                    <Image className="card-art" src="/card-smile.webp" alt="" width={768} height={768} preload draggable={false} />
                    <span className="card-label" aria-hidden="true">каживиц.</span>
                    <span className="card-bottom" aria-hidden="true"><Sparkle /> КВ</span>
                  </button>
                )}
              </div>
            </div>
            <p className="stage-status" role="status">{!panel && status}</p>
          </div>
        </section>

        {!sharedJoke && (
          <>
            <section className="action-grid" aria-label="Штек и нови вицеви">
              <a href="#shtek" className="action-tile">
                <span className="tile-icon"><Layers3 /></span>
                <span><strong>Твојот штек</strong><small>Вицовите што си ги отворил.</small></span>
              </a>
              <button type="button" className="action-tile submit-tile" onClick={() => openPanel("submit")}>
                <span className="tile-icon"><PenLine /></span>
                <span><strong>Знаеш појак? Кажи го.</strong><small>Додај свој виц.</small></span>
              </button>
            </section>

            <section className="archive" id="shtek" aria-labelledby="archive-title">
              <div className="section-heading">
                <h2 id="archive-title">Штек<span>.</span></h2>
                <span className="archive-stats">{archive.length} {archive.length === 1 ? "карта" : "карти"} <span aria-hidden="true">/</span> {points} {points === 1 ? "поен" : "поени"}</span>
              </div>
              {archive.length ? (
                <ul className="archive-cards">
                  {archive.map((joke) => {
                    const count = game.openings.filter((entry) => entry.slug === joke.slug).length
                    return (
                      <li key={joke.slug}>
                        <button type="button" className="archive-card" onClick={() => openPanel("joke", joke)}>
                          <span className="archive-tag">{joke.category}</span>
                          {count > 1 && <span className="repeat-count">×{count}</span>}
                          <strong>{joke.title}</strong>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <div className="archive-empty"><LockKeyhole aria-hidden="true" /><p>Отвори ја првата карта и ќе те чека тука.</p><a href="#main" className="plain-link">Назад до картата</a></div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className="shell site-footer">
        <Link href="/" className="wordmark" aria-label="Кажи виц, почетна">кажи<span>виц</span><b>.</b></Link>
        <span>Македонски хумор · 18+</span>
      </footer>

      <dialog className="modal" ref={dialog} onClose={closePanel} aria-labelledby="dialog-title">
        {panel && (
          <>
            <div className="modal-header">
              <h2 id="dialog-title">{panel === "submit" ? "Кажи виц" : "Од твојот штек"}</h2>
              <Button type="button" variant="ghost" size="icon" onClick={() => dialog.current?.close()} aria-label="Затвори"><X /></Button>
            </div>
            {panel === "joke" && archiveJoke && (
              <div className="archive-joke">{jokeCopy(archiveJoke)}{actions(archiveJoke, true)}</div>
            )}
            {panel === "submit" && (
              <form className="submission" onSubmit={submitDraft}>
                <label>Наслов<input autoFocus value={draft.title} required maxLength={80} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
                <label>Виц<textarea value={draft.text} required rows={5} maxLength={1600} onChange={(event) => setDraft({ ...draft, text: event.target.value })} /></label>
                <label>Категорија<select value={draft.category} required onChange={(event) => setDraft({ ...draft, category: event.target.value })}>
                  <option value="" disabled>Избери категорија</option>
                  {categories.map((category) => <option key={category}>{category}</option>)}
                </select></label>
                <p className="draft-note"><CircleHelp aria-hidden="true" /> Оваа верзија чува нацрти на уредот.</p>
                <Button type="submit" className="main-button"><Check /> Зачувај нацрт</Button>
              </form>
            )}
            <p className="modal-status" role="status">{panelStatus}</p>
          </>
        )}
      </dialog>
    </>
  )
}
