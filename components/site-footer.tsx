import Link from "next/link"

export function SiteFooter({ english = false }: { english?: boolean }) {
  return (
    <footer className="shell site-footer" lang={english ? "en" : undefined}>
      <Link
        href="/"
        className="wordmark"
        aria-label={english ? "Vidivic home" : "Види виц, почетна"}
      >
        види<span>виц</span>
      </Link>
      <span>
        {english ? "Macedonian humor · 18+" : "Македонски хумор · 18+"}
      </span>
      <Link href="/vicevi/" className="footer-jokes">
        {english ? "Jokes" : "Вицеви"}
      </Link>
      <Link className="mobile-footer-link" href="/za-nas/">{english ? "About" : "За нас"}</Link>
      <Link className="mobile-footer-link" href="/design/" lang="en">Design</Link>
    </footer>
  )
}
