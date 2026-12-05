import Link from "next/link"

export function SiteFooter({ english = false }: { english?: boolean }) {
  return (
    <footer className="shell site-footer" lang={english ? "en" : undefined}>
      <Link
        href="/"
        className="wordmark"
        aria-label={english ? "Kazhivic home" : "Кажи виц, почетна"}
      >
        {english ? (
          "kazhivic"
        ) : (
          <>
            кажи<span>виц</span>
          </>
        )}
        <b>.</b>
      </Link>
      <span>
        {english ? "Macedonian humor · 18+" : "Македонски хумор · 18+"}
      </span>
      <Link href="/vicevi/" className="footer-jokes">
        {english ? "Jokes" : "Вицеви"}
      </Link>
    </footer>
  )
}
