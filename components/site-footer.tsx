import Link from "next/link"
import { SiteWordmark } from "@/components/site-wordmark"

export function SiteFooter({ english = false }: { english?: boolean }) {
  return (
    <footer className="shell site-footer" lang={english ? "en" : undefined}>
      <SiteWordmark english={english} />
      <span>
        {english ? "Macedonian humor · 18+" : "Македонски хумор · 18+"}
      </span>
      <Link href="/vicevi/" className="footer-jokes">
        {english ? "Jokes" : "Вицеви"}
      </Link>
      <Link className="mobile-footer-link" href="/za-nas/">{english ? "About" : "За нас"}</Link>
    </footer>
  )
}
