import Image from "next/image"

const versionBase = process.env.NEXT_PUBLIC_KAZIVIC_VERSION_BASE ?? ""

export function CardFaceQuote() {
  return (
    <Image
      className="card-face-quote"
      src={`${versionBase}/card-rarities/quote.svg`}
      alt=""
      width={117}
      height={96}
    />
  )
}
