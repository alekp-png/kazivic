"use client";

import gsap from "gsap";
import { Clock3, Club, Layers3, PencilLine, Rotate3D, Share2, Smile, Sparkle, Star, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { categories, jokes, type Joke } from "./jokes";
import { drawJoke, emptyGame, gameKey, getDay, readGame, writeGame } from "./local-game";

type Panel = "archive" | "submit";

export function JokeSite({ sharedJoke }: { sharedJoke?: Joke }) {
  const [game, setGame] = useState(emptyGame);
  const [day, setDay] = useState("");
  const [revealedShared, setRevealedShared] = useState(false);
  const [flipping, setFlipping] = useState(false);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [selected, setSelected] = useState<Joke | null>(null);
  const [notice, setNotice] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const card = useRef<HTMLDivElement>(null);
  const animation = useRef<gsap.core.Timeline | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const focusBeforeDialog = useRef<HTMLElement | null>(null);
  const [draft, setDraft] = useState({ title: "", body: "", category: "" });

  const opening = game.openings.find((entry) => entry.day === day);
  const joke = sharedJoke
    ? revealedShared ? sharedJoke : undefined
    : jokes.find(({ id }) => id === opening?.id);
  const archive = Array.from(new Set(game.openings.map(({ id }) => id).reverse()))
    .flatMap((id) => jokes.filter((entry) => entry.id === id));
  const points = Object.keys(game.ratings).length;

  useEffect(() => {
    function sync() {
      setDay(getDay());
      const saved = readGame();
      if (saved) setGame(saved);
    }
    function onStorage(event: StorageEvent) {
      if (event.key === gameKey || event.key === null) sync();
    }
    sync();
    try {
      const savedDraft = localStorage.getItem("kazivic:draft");
      if (savedDraft) setDraft(JSON.parse(savedDraft));
    } catch {
      // The form remains available for the current session.
    }
    const timer = window.setInterval(sync, 30000);
    window.addEventListener("focus", sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", sync);
      window.removeEventListener("storage", onStorage);
      animation.current?.kill();
    };
  }, []);

  useEffect(() => {
    if (panel && !dialog.current?.open) dialog.current?.showModal();
  }, [panel]);

  function finishFlip() {
    if (sharedJoke) {
      setRevealedShared(true);
      return;
    }
    const today = getDay();
    const latest = readGame() ?? game;
    if (latest.openings.some((entry) => entry.day === today)) {
      setDay(today);
      setGame(latest);
      return;
    }
    const next = { ...latest, openings: [...latest.openings, { day: today, id: drawJoke().id }] };
    writeGame(next);
    setDay(today);
    setGame(next);
  }

  function flip() {
    if (flipping || joke || !day || animation.current?.isActive()) return;
    setNotice("");
    setShareUrl("");
    if (!card.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishFlip();
      return;
    }
    setFlipping(true);
    animation.current = gsap.timeline({
      onComplete: () => {
        setFlipping(false);
        animation.current = null;
      },
    })
      .to(card.current, { rotateY: 90, scale: 0.94, duration: 0.22, ease: "power2.in" })
      .call(finishFlip)
      .set(card.current, { rotateY: -90 })
      .to(card.current, { rotateY: 0, scale: 1, duration: 0.46, ease: "back.out(1.5)", clearProps: "transform" });
  }

  function rate(id: string, rating: number) {
    const latest = readGame() ?? game;
    const existing = latest.ratings[id];
    if (existing === rating) return;
    const next = { ...latest, ratings: { ...latest.ratings, [id]: rating } };
    writeGame(next);
    setGame(next);
    setNotice(existing ? "Оценката е сменета." : "Гласот е зачуван. +1 поен");
  }

  async function share(id: string) {
    const path = new URL(`/vic/${id}/`, window.location.href).href;
    try {
      await navigator.clipboard.writeText(path);
      setNotice("Линкот е копиран.");
    } catch {
      setShareUrl(path);
    }
  }

  function openPanel(name: Panel) {
    focusBeforeDialog.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setSelected(null);
    setNotice("");
    setShareUrl("");
    setPanel(name);
  }

  function closePanel() {
    setPanel(null);
    setSelected(null);
    setNotice("");
    setShareUrl("");
    focusBeforeDialog.current?.focus();
  }

  function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.title.trim() || !draft.body.trim()) {
      setNotice("Внеси наслов и текст за вицот.");
      return;
    }
    try {
      localStorage.setItem("kazivic:draft", JSON.stringify(draft));
      setNotice("Нацртот е зачуван на овој уред.");
    } catch {
      setNotice("Прелистувачот го блокира зачувувањето.");
    }
  }

  function starRating(entry: Joke) {
    const currentRating = game.ratings[entry.id] ?? 0;
    return (
      <div className="rating" role="group" aria-label="Оцени го вицот">
        {[1, 2, 3, 4, 5].map((value) => (
          <button key={value} type="button" className={value <= currentRating ? "star active" : "star"}
            aria-label={value === 1 ? "1 ѕвезда" : `${value} ѕвезди`}
            aria-pressed={currentRating === value} onClick={() => rate(entry.id, value)}>
            <Star size={20} aria-hidden="true" />
          </button>
        ))}
      </div>
    );
  }

  function cardBody(entry: Joke) {
    return (
      <>
        <div className="card-tags">
          <span>{entry.category}</span>
          {entry.warning && <span className="warning">18+</span>}
        </div>
        <h2>{entry.title}</h2>
        <p className="joke-text">{entry.body}</p>
      </>
    );
  }

  return (
    <>
      <header className="site-header">
        <div className="header-inner shell">
          <a href="/" className="brand" aria-label="Кажи виц, почетна">кажи<span>виц.</span></a>
          <nav className="nav-pill" aria-label="Главна навигација">
            <a className={sharedJoke ? "" : "current"} aria-current={sharedJoke ? undefined : "page"} href="/">Дневен виц</a>
            <button type="button" onClick={() => openPanel("archive")}>Штек</button>
          </nav>
          <button type="button" className="header-submit" aria-label="Кажи виц" onClick={() => openPanel("submit")}>
            <PencilLine size={16} aria-hidden="true" /> <span>Кажи виц</span>
          </button>
        </div>
      </header>

      <main className="shell">
        <section className="hero" aria-labelledby="hero-title">
          <div className="intro">
            <div className="status"><span />{sharedJoke ? "СПОДЕЛЕН ВИЦ" : "ДНЕВЕН ВИЦ"}</div>
            <h1 id="hero-title">{sharedJoke ? "Ти пратија" : "Отвори"}<br /><em>виц.</em></h1>
            <p>{sharedJoke ? "Ај отвори го." : "Еден виц на ден. Преврти ја картата и види што ти се падна."}</p>
            {joke && sharedJoke ? (
              <a className="button primary" href="/"><Club size={20} aria-hidden="true" /> Мојот дневен виц</a>
            ) : joke ? (
              <button className="button primary" type="button" onClick={() => openPanel("archive")}><Layers3 size={20} aria-hidden="true" /> Отвори го штекот</button>
            ) : (
              <button className="button primary" type="button" onClick={flip} disabled={!day || flipping}>
                <Rotate3D size={20} aria-hidden="true" /> Преврти ја картата
              </button>
            )}
            {flipping && <button type="button" className="text-button" onClick={() => animation.current?.progress(1)}>Прескокни ја анимацијата</button>}
            {!sharedJoke && <div className="reset"><Clock3 size={16} aria-hidden="true" /> Нова карта на полноќ</div>}
          </div>
          <div className="stage">
            <div className="stage-grid" aria-hidden="true" />
            <Sparkle className="stage-sparkle" size={40} aria-hidden="true" />
            <div className="deck">
              <div className="card" ref={card}>
                {joke ? (
                  <article className="card-face revealed" aria-live="polite">
                    {cardBody(joke)}
                    {!sharedJoke && (
                      <div className="card-actions">
                        {starRating(joke)}
                        <button type="button" className="icon-button" aria-label="Копирај линк до вицот" onClick={() => share(joke.id)}><Share2 size={20} /></button>
                      </div>
                    )}
                  </article>
                ) : (
                  <button className="card-face card-back" type="button" onClick={flip} disabled={!day || flipping} aria-label="Отвори ја картата">
                    <span className="card-corner top"><Club size={16} /><span>КВ</span></span>
                    <Image src="/smile-token.webp" alt="" width={900} height={600} preload draggable={false} className="token" />
                    <span className="card-corner bottom"><Club size={16} /><span>КВ</span></span>
                    <span className="card-wordmark">кажи<span>виц.</span></span>
                  </button>
                )}
              </div>
            </div>
            <div className="stage-note">
              {!joke && <><Club size={16} aria-hidden="true" /> {sharedJoke ? "КАРТА ОД ПРИЈАТЕЛ" : "ЕДНА КАРТА ДНЕВНО"}</>}
              {joke && !sharedJoke && <button type="button" onClick={() => openPanel("submit")}>Знаеш појак? Кажи го.</button>}

              {shareUrl && !panel && <input aria-label="Линк до вицот" className="share-url" readOnly value={shareUrl} onFocus={(event) => event.target.select()} />}
            </div>
          </div>
        </section>
        <div className="announcement" role="status">{!panel && notice}</div>

        {!sharedJoke && (
          <div className="quick-links">
            <button type="button" className="quick-link" onClick={() => openPanel("archive")}>
              <span className="quick-icon"><Layers3 size={24} aria-hidden="true" /></span>
              <span><strong>Твојот штек</strong><small>Сите карти што си ги отворил.</small></span>
            </button>
            <button type="button" className="quick-link" onClick={() => openPanel("submit")}>
              <span className="quick-icon"><PencilLine size={24} aria-hidden="true" /></span>
              <span><strong>Знаеш појак? Кажи го.</strong><small>Додај свој виц.</small></span>
            </button>
          </div>
        )}
      </main>

      <footer className="shell footer"><span>Кажи виц</span><span>Македонски вицеви · 18+</span></footer>

      <dialog className="panel" ref={dialog} onClose={closePanel} aria-labelledby="panel-title">
        {panel && (
          <>
            <div className="panel-header">
              <h2 id="panel-title">{panel === "archive" ? "Штек" : "Кажи виц"}</h2>
              <button type="button" className="icon-button" aria-label="Затвори" onClick={() => dialog.current?.close()}><X size={24} /></button>
            </div>
            {panel === "archive" && (
              <>
                <p className="panel-meta">{archive.length} {archive.length === 1 ? "карта" : "карти"} · {points} {points === 1 ? "поен" : "поени"}</p>
                {archive.length === 0 && <p className="empty"><Smile size={24} aria-hidden="true" /> Отвори го првиот виц и ќе те чека тука.</p>}
                {selected ? (
                  <div className="archive-detail">
                    <button type="button" className="text-button" onClick={() => { setSelected(null); setNotice(""); setShareUrl(""); }}>Назад во штекот</button>
                    {cardBody(selected)}
                    <div className="card-actions">
                      {starRating(selected)}
                      <button type="button" className="icon-button" aria-label="Копирај линк до вицот" onClick={() => share(selected.id)}><Share2 size={20} /></button>
                    </div>
                  </div>
                ) : (
                  <ul className="archive-list">
                    {archive.map((entry) => {
                      const count = game.openings.filter(({ id }) => id === entry.id).length;
                      return <li key={entry.id}><button type="button" onClick={() => setSelected(entry)}><span>{entry.title}</span><small>{count > 1 ? `×${count} · ` : ""}{entry.category}</small></button></li>;
                    })}
                  </ul>
                )}
              </>
            )}
            {panel === "submit" && (
              <form className="submit-form" onSubmit={saveDraft}>
                <p className="panel-meta">Во оваа верзија, вицот се чува како нацрт на овој уред.</p>
                <label>Наслов<input value={draft.title} required maxLength={80} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
                <label>Виц<textarea value={draft.body} required maxLength={1600} rows={5} onChange={(event) => setDraft({ ...draft, body: event.target.value })} /></label>
                <label>Категорија<select value={draft.category} required onChange={(event) => setDraft({ ...draft, category: event.target.value })}>
                  <option value="" disabled>Избери категорија</option>
                  {categories.map((category) => <option key={category}>{category}</option>)}
                </select></label>
                <button type="submit" className="button primary">Зачувај нацрт</button>
              </form>
            )}
            {notice && <p className="panel-notice" role="status">{notice}</p>}
            {shareUrl && <input aria-label="Линк до вицот" className="share-url" readOnly value={shareUrl} onFocus={(event) => event.target.select()} />}
          </>
        )}
      </dialog>
    </>
  );
}
