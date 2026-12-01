import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JokeSite } from "@/components/joke-site"
import { repeatDraws } from "@/lib/daily-game"
import { developmentJoke, jokes } from "@/lib/jokes"

const shareableJokes = repeatDraws ? [...jokes, developmentJoke] : jokes

export const metadata: Metadata = {
  title: "Ти пратија виц · Кажи виц",
  description: "Ти пратија виц. Ај отвори го.",
  openGraph: {
    title: "Ти пратија виц",
    description: "Ај отвори го.",
  },
}

export function generateStaticParams() {
  return shareableJokes.map(({ slug }) => ({ slug }))
}

export default async function SharePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const joke = shareableJokes.find((entry) => entry.slug === slug)
  if (!joke) notFound()
  return <JokeSite sharedJoke={joke} />
}
