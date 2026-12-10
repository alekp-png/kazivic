import type { Metadata } from "next"
import { SiteFooter } from "@/components/site-footer"
import { SiteHeader } from "@/components/site-header"

export const metadata: Metadata = { title: "За нас · Кажи виц" }

export default function AboutPage() {
  return (
    <>
      <SiteHeader current="/za-nas/" />
      <main className="shell collection-shell">
        <section className="archive" aria-labelledby="about-title">
          <div className="section-heading">
            <h1 id="about-title">За нас<span>.</span></h1>
            <p className="archive-subtitle">
              Кажи виц е место за македонски хумор. Отвори го дневниот виц, зачувај ги омилените и сподели ги со пријателите.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  )
}
