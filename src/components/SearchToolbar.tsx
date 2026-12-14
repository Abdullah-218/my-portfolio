'use client'

import { useEffect, useRef } from 'react'

type Props = {
  query: string
  onQueryChange: (value: string) => void
  tags: [string, number][]
  activeTag: string
  onTagChange: (tag: string) => void
  placeholder?: string
}

export default function SearchToolbar({
  query,
  onQueryChange,
  tags,
  activeTag,
  onTagChange,
  placeholder = 'grep…',
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="toolbar">
      <div className="toolbar__search">
        <span className="toolbar__prompt" aria-hidden="true">
          ›
        </span>
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
        />
        <kbd className="kbd">⌘K</kbd>
      </div>

      <div className="chips">
        {tags.map(([tag, count]) => (
          <button
            key={tag}
            type="button"
            className={activeTag === tag ? 'chip chip--active' : 'chip'}
            onClick={() => onTagChange(tag)}
            aria-pressed={activeTag === tag}
          >
            {tag}
            <span className="chip__count">{count}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
