import type { ReactNode } from 'react'

type Props = {
  className: string
  text: string
  highlights: string[]
}

export default function Tagline({ className, text, highlights }: Props) {
  const phrases = [...new Set(highlights.filter(Boolean))]
  const parts: ReactNode[] = []
  let cursor = 0

  while (cursor < text.length) {
    let matchIndex = text.length
    let matchPhrase = ''

    for (const phrase of phrases) {
      const index = text.indexOf(phrase, cursor)
      if (
        index !== -1 &&
        (index < matchIndex || (index === matchIndex && phrase.length > matchPhrase.length))
      ) {
        matchIndex = index
        matchPhrase = phrase
      }
    }

    if (!matchPhrase) {
      parts.push(text.slice(cursor))
      break
    }

    if (matchIndex > cursor) parts.push(text.slice(cursor, matchIndex))
    parts.push(
      <span className="accent" key={`${matchIndex}-${matchPhrase}`}>
        {matchPhrase}
      </span>,
    )
    cursor = matchIndex + matchPhrase.length
  }

  return <p className={className}>{parts}</p>
}
