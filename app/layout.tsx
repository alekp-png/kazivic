import type { Metadata, Viewport } from "next"
import { Geist_Mono } from "next/font/google"
import localFont from "next/font/local"
import { CardAnimationSwitcher } from "@/components/card-animation-switcher"
import { CardDesignSwitcher } from "@/components/card-design-switcher"
import { CardTiltWidget } from "@/components/card-tilt-widget"
import { StrokeEasingSwitcher } from "@/components/stroke-easing-switcher"
import { VersionSwitcher } from "@/components/version-switcher"
import { BackgroundSwitcher } from "@/components/background-switcher"
import { hasPreviewControls, previewStorageKey, savedPreviewPreferences } from "@/lib/saved-preview"
import { SiteFont } from "@/components/site-font"
import { MobileNavigation } from "@/components/mobile-navigation"
import { PreviewViewSwitcher } from "@/components/preview-view-switcher"

import "./globals.css"
import "./navigation.css"
import "./card-designs.css"
import "./card-animations.css"

const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})
const firaFallback = localFont({
  src: [
    { path: "./fonts/FiraSans-Regular.ttf", weight: "400" },
    { path: "./fonts/FiraSans-SemiBold.ttf", weight: "600" },
    { path: "./fonts/FiraSans-Bold.ttf", weight: "700" },
  ],
  variable: "--font-fira-local",
  preload: false,
  adjustFontFallback: false,
})

const initialTiltScript = `
  if (location.pathname === '/') {
    const sheet = document.getElementById('initial-tilt-style')?.sheet;
    const ruleIndex = sheet?.insertRule('.hero-stage[data-home-card] {}');
    const style = sheet?.cssRules[ruleIndex]?.style;
    const offset = (position, center, extent) => {
      const anchor = center > 0 && center < extent ? center : extent / 2;
      const delta = position - anchor;
      return Math.max(-1, Math.min(1, delta / (delta < 0 ? anchor : extent - anchor)));
    };
    const track = (event) => {
      if (event.pointerType !== 'mouse') return;
      const stage = document.querySelector('.hero-stage[data-home-card]');
      if (!stage || !stage.querySelector('.card-tilt[data-idle="true"]')) return;
      const bounds = stage.getBoundingClientRect();
      style?.setProperty('--tilt-y', (1.2 * 7 * offset(event.clientX, bounds.left + bounds.width / 2, innerWidth)) + 'deg');
      style?.setProperty('--tilt-x', (-1.2 * 6 * offset(event.clientY, bounds.top + bounds.height / 2, innerHeight)) + 'deg');
    };
    window.addEventListener('pointermove', track, { passive: true });
    window.addEventListener('vidivic:tilt-ready', () => {
      window.removeEventListener('pointermove', track);
      if (ruleIndex !== undefined) sheet.deleteRule(ruleIndex);
    }, { once: true });
  }
`

export const metadata: Metadata = {
  title: "Кажи виц",
  description: "Една карта на ден. Преврти ја и види што ти се паднало.",
}

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#0a0c0d" }

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const version = process.env.NEXT_PUBLIC_KAZIVIC_VERSION
  return (
    <html
      lang="mk"
      className={`dark ${mono.variable} ${firaFallback.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <link rel="stylesheet" href="https://use.typekit.net/jtf2vma.css" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Rubik:ital,wght@0,300..900;1,300..900&display=swap" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Commissioner:wght@100..900&display=swap" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&display=swap" />
        <script dangerouslySetInnerHTML={{ __html: `
          try {
            if (window.frameElement?.hasAttribute('data-iphone-14-screen')) {
              document.documentElement.dataset.iphonePreview = '';
            }
          } catch {}
          try {
            const font = localStorage.getItem(${JSON.stringify(previewStorageKey("vidivic:site-font"))}) ?? ${JSON.stringify(savedPreviewPreferences?.["vidivic:site-font"] ?? "")};
            if (font) document.documentElement.dataset.siteFont = font;
          } catch {}
        ` }} />
        <style id="initial-cardback-style" />
        <script dangerouslySetInnerHTML={{ __html: `try{if(location.pathname==='/'){const a=['goofy','heart-eyes','laugh','wink','surprised','dizzy'];const p=Number(sessionStorage.getItem('vidivic:last-cardback')??-1);const i=(p+1+Math.floor(Math.random()*(a.length-1)))%a.length;sessionStorage.setItem('vidivic:initial-cardback',String(i));sessionStorage.setItem('vidivic:last-cardback',String(i));const s=document.getElementById('initial-cardback-style').sheet;s.insertRule('.hero-stage .pack-artwork-face{visibility:hidden}');s.insertRule('.hero-stage .pack-artwork::before{content:"";position:absolute;left:9.22%;top:20.09%;width:81.72%;aspect-ratio:1;background:url("/cardbacks/'+a[i]+'.png") center/contain no-repeat;filter:drop-shadow(0 0 3.2cqw rgba(211,211,211,.2))}')}}catch{}` }} />
        <style id="initial-tilt-style" />
        <script dangerouslySetInnerHTML={{ __html: initialTiltScript }} />
      </head>
      <body suppressHydrationWarning>
        <SiteFont />
        {children}
        <MobileNavigation />
        {version && hasPreviewControls && (
          <>
            <StrokeEasingSwitcher />
            <CardTiltWidget />
            <CardAnimationSwitcher />
            <CardDesignSwitcher />
          </>
        )}
        <div className="bottom-preview-widgets">
          {version && <VersionSwitcher active={version} />}
          {version && hasPreviewControls && <BackgroundSwitcher />}
          <PreviewViewSwitcher />
        </div>
      </body>
    </html>
  )
}
