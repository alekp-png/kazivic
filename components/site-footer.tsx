import Link from "next/link"

export function SiteFooter() {
  return (
    <footer className="shell site-footer">
      <Link href="/" className="wordmark" aria-label="Кажи виц, почетна">
        кажи<span>виц</span>
        <b>.</b>
      </Link>
      <span>Македонски хумор · 18+</span>
      <Link href="/vicevi/" className="footer-jokes">
        Вицеви
      </Link>
    </footer>
  )
}
