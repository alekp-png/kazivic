import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JokeSite } from "@/components/joke-site"
import { jokes } from "@/lib/jokes"

export const metadata: Metadata = {
  title: "Ти пратија виц · Кажи виц",
  description: "Ти пратија виц. Ај отвори го.",
  openGraph: {
    title: "Ти пратија виц",
    description: "Ај отвори го.",
  },
}

export function generateStaticParams() {
  return jokes.map(({ slug }) => ({ slug }))
}

export default async function SharePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const joke = jokes.find((entry) => entry.slug === slug)
  if (!joke) notFound()
  return <JokeSite sharedJoke={joke} />
}
