import type { ReactNode } from 'react'

type Props = {
  children: ReactNode
  className?: string
  caret?: boolean
}

export default function PromptHeading({ children, className = '', caret = true }: Props) {
  return (
    <h1 className={`prompt-heading ${className}`.trim()}>
      <span className="prompt-sign" aria-hidden="true">
        $
      </span>
      <span>{children}</span>
      {caret ? <span className="caret" aria-hidden="true" /> : null}
    </h1>
  )
}
