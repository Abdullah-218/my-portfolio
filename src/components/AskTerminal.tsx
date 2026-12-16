'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, type ReactNode } from 'react'

const SITE_PATH = /((?:~\/|\/)(?:projects|blog|about|recommendations|contact|skills)(?:\/[\w-]+)?)/g

/** Turns paths in a reply into links so "→ /projects" is clickable. */
function withLinks(text: string): ReactNode[] {
  return text.split(SITE_PATH).map((part, index) =>
    index % 2 === 1 ? (
      <Link className="ask__link" href={part.replace(/^~\//, '/')} key={`${part}-${index}`}>
        {part}
      </Link>
    ) : (
      part
    ),
  )
}

type Engine = 'script' | 'local-model' | 'gemini'

type StreamEvent = {
  delta?: string
  done?: boolean
  engine?: Engine
  navigate?: string
  error?: string
}

/**
 * Reveals text at a steady characters-per-second pace so every answer — streamed
 * tokens or a one-shot scripted line — types itself out like a chat reply.
 */
function createTypewriter() {
  let pending = ''
  let finished = false
  let frame = 0

  return {
    push(chunk: string) {
      pending += chunk
    },
    finish() {
      finished = true
    },
    stop() {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      pending = ''
      finished = true
    },
    start(onFrame: (slice: string, done: boolean) => void) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // No typing animation for visitors who ask for reduced motion.
        const flush = () => {
          if (pending.length > 0) {
            const all = pending
            pending = ''
            onFrame(all, false)
          }
          if (finished) onFrame('', true)
          else frame = requestAnimationFrame(flush)
        }
        frame = requestAnimationFrame(flush)
        return
      }

      // Time-based (not per-frame) so the pace is the same on 60Hz and 120Hz displays.
      const CPS = 60
      let carry = 0
      let last = 0

      const step = (now: number) => {
        frame = 0
        if (pending.length > 0) {
          const dt = last ? Math.min(now - last, 1000) : 0
          last = now
          carry += (dt / 1000) * CPS
          const take = Math.min(pending.length, Math.floor(carry))
          if (take > 0) {
            carry -= take
            const slice = pending.slice(0, take)
            pending = pending.slice(take)
            onFrame(slice, false)
          }
          frame = requestAnimationFrame(step)
          return
        }
        last = 0
        carry = 0
        if (finished) onFrame('', true)
        else frame = requestAnimationFrame(step)
      }
      if (!frame) frame = requestAnimationFrame(step)
    },
  }
}
/** macOS-style window glyphs, drawn inline so they scale cleanly. */
function DotGlyph({ kind }: { kind: 'close' | 'min' | 'zoom' }) {
  if (kind === 'close') {
    return (
      <svg className="ask__glyph" viewBox="0 0 8 8" aria-hidden="true">
        <path
          d="M1.5 1.5 6.5 6.5M6.5 1.5 1.5 6.5"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.4"
        />
      </svg>
    )
  }
  if (kind === 'min') {
    return (
      <svg className="ask__glyph" viewBox="0 0 8 8" aria-hidden="true">
        <path
          d="M1.5 4h5"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth="1.4"
        />
      </svg>
    )
  }
  return (
    <svg className="ask__glyph" viewBox="0 0 8 8" aria-hidden="true">
      <path
        d="M4.6 1H7v2.4M3.4 7H1V4.6M6.6 1.4 4.7 3.3M1.4 6.6l1.9-1.9"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.2"
      />
    </svg>
  )
}

type Message = {
  id: number
  from: 'bot' | 'you'
  text: string
  engine?: Engine
  streaming?: boolean
}

type Props = {
  botName: string
  connectedTo: string
  suggestions: string[]
}

export default function AskTerminal({ botName, connectedTo, suggestions }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  const [typing, setTyping] = useState(false)
  const [open, setOpen] = useState(false)
  const [bodyHeight, setBodyHeight] = useState(0)
  const logRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const nextId = useRef(0)
  const navTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const router = useRouter()

  useEffect(
    () => () => {
      if (navTimer.current) clearTimeout(navTimer.current)
    },
    [],
  )

  // The panel height is measured, not guessed, so the shutter animation lands
  // exactly on the content height in both directions.
  useEffect(() => {
    const body = bodyRef.current
    if (!body) return

    const measure = () => setBodyHeight(body.scrollHeight)
    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(body)

    // Re-measure when the panel re-wraps (viewport change / font swap).
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [messages, busy])

  function setExpanded(next: boolean) {
    if (next) {
      const measured = bodyRef.current?.scrollHeight
      if (measured) setBodyHeight(measured)
    }
    setOpen(next)
  }

  async function ask(raw: string) {
    const question = raw.trim()
    if (!question || busy) return

    setValue('')
    setExpanded(true)
    setMessages((prev) => [...prev, { id: (nextId.current += 1), from: 'you', text: question }])
    setBusy(true)

    const botId = (nextId.current += 1)
    setMessages((prev) => [...prev, { id: botId, from: 'bot', text: '', streaming: true }])

    // Set by `cd` commands: the page opens once the reply has finished typing.
    let destination: string | null = null

    const writer = createTypewriter()
    const append = (slice: string, done: boolean) => {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === botId
            ? { ...message, text: message.text + slice, streaming: !done }
            : message,
        ),
      )
      if (done) {
        setBusy(false)
        setTyping(false)
        if (destination) {
          const href = destination
          destination = null
          navTimer.current = setTimeout(() => router.push(href), 550)
        }
      }
    }

    writer.start(append)
    setTyping(true)

    const history = messages.slice(-6).map((message) => ({
      role: message.from === 'you' ? 'user' : 'model',
      content: message.text,
    }))

    try {
      const response = await fetch('/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, history, stream: true }),
      })

      const type = response.headers.get('content-type') ?? ''

      if (type.includes('text/event-stream') && response.body) {
        // Read the server-sent events as they arrive.
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        let first = true

        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })

          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''

          for (const line of lines) {
            if (!line.startsWith('data:')) continue
            let event: StreamEvent
            try {
              event = JSON.parse(line.slice(5).trim()) as StreamEvent
            } catch {
              continue
            }
            if (event.delta) {
              if (first) {
                first = false
                setTyping(false)
              }
              writer.push(event.delta)
            }
            if (event.done && event.engine) {
              const answeredWith = event.engine
              setMessages((prev) =>
                prev.map((message) =>
                  message.id === botId ? { ...message, engine: answeredWith } : message,
                ),
              )
            }
            if (event.navigate) destination = event.navigate
          }
        }
      } else {
        // Non-streaming fallback: still type the reply out.
        const data = (await response.json().catch(() => ({}))) as {
          reply?: string
          error?: string
          engine?: Engine
          navigate?: string
        }
        const reply =
          typeof data.reply === 'string' && data.reply
            ? data.reply
            : (data.error ?? 'Terminal glitch. Try that again.')
        if (data.navigate) destination = data.navigate
        setTyping(false)
        setMessages((prev) =>
          prev.map((message) =>
            message.id === botId ? { ...message, engine: data.engine } : message,
          ),
        )
        writer.push(reply)
      }
    } catch {
      setTyping(false)
      writer.push('Connection dropped. Try again.')
    } finally {
      writer.finish()
    }
  }

  return (
    <div
      className={`ask ${open ? 'ask--open' : 'ask--closed'}${busy ? ' ask--streaming' : ''}`}
      role="region"
      aria-label={`Ask ${botName} about this site`}
      onClick={() => {
        if (!open) setExpanded(true)
      }}
    >
      <div className="ask__bar">
        <span className="ask__dots">
          <button
            aria-label="Close terminal and clear the conversation"
            className="ask__dot ask__dot--close"
            onClick={(event) => {
              event.stopPropagation()
              setMessages([])
              setExpanded(false)
            }}
            title="close"
            type="button"
          >
            <DotGlyph kind="close" />
          </button>
          <button
            aria-label={open ? 'Minimize terminal' : 'Already minimized'}
            className="ask__dot ask__dot--min"
            disabled={!open}
            onClick={() => setExpanded(false)}
            title={open ? 'shrink' : 'already shrunk'}
            type="button"
          >
            <DotGlyph kind="min" />
          </button>
          <button
            aria-controls="ask-body"
            aria-expanded={open}
            aria-label={open ? 'Already expanded' : 'Expand terminal'}
            className="ask__dot ask__dot--zoom"
            disabled={open}
            onClick={() => setExpanded(true)}
            title={open ? 'already expanded' : 'expand'}
            type="button"
          >
            <DotGlyph kind="zoom" />
          </button>
        </span>
        <span className="ask__path">~/ask-me.sh</span>
        <span className="ask__bar-right">
          <span
            aria-label={open ? '200 ~ ready' : '204 ~ rest'}
            className={open ? 'ask__status' : 'ask__status ask__status--rest'}
          >
            <span className="dot" aria-hidden="true" />
            <span>{open ? '200 ~ ready' : '204 ~ rest'}</span>
          </span>
          <button
            aria-checked={open}
            aria-controls="ask-body"
            aria-label={
              open ? 'Turn terminal off and collapse it' : 'Turn terminal on and expand it'
            }
            className="ask__power"
            onClick={() => setExpanded(!open)}
            role="switch"
            type="button"
          >
            <span aria-hidden="true" className="ask__track">
              <span className="ask__knob" />
            </span>
          </button>
        </span>
      </div>

      <div className="ask__body" id="ask-body" style={{ height: open ? bodyHeight : 0 }}>
        <div className="ask__body-inner" ref={bodyRef}>
          <div className="ask__log" ref={logRef} role="log" aria-live="polite">
            <p className="ask__system">
              <span className="faint">{'// system'}</span>
              <br />
              connected to {connectedTo} — ask anything.
            </p>

            {messages.map((message) => {
              // A reply that has not produced its first character yet is the
              // thinking dots below — never a second "❯ abdullah" header.
              if (message.from === 'bot' && message.streaming && !message.text) return null

              return message.from === 'bot' ? (
                <div className="ask__msg" key={message.id}>
                  <span className="ask__who">
                    ❯ {botName}{' '}
                    <span className="ask__cloud" aria-hidden="true">
                      ☁️
                    </span>
                  </span>
                  <p className={message.streaming ? 'ask__text ask__streaming' : 'ask__text'}>
                    {withLinks(message.text)}
                    {message.streaming ? <span className="ask__caret" aria-hidden="true" /> : null}
                  </p>
                </div>
              ) : (
                <div className="ask__msg ask__msg--you" key={message.id}>
                  <span className="ask__who">❯ you</span>
                  <p className="ask__text ask__text--you">{message.text}</p>
                </div>
              )
            })}

            {typing ? (
              <div className="ask__msg">
                <span className="ask__who">
                  ❯ {botName}{' '}
                  <span className="ask__cloud" aria-hidden="true">
                    ☁️
                  </span>
                </span>
                <p className="ask__text ask__typing" aria-label="thinking">
                  <i />
                  <i />
                  <i />
                </p>
              </div>
            ) : null}
          </div>

          <div className="ask__chips">
            {suggestions.map((suggestion) => (
              <button
                className="ask__chip"
                key={suggestion}
                onClick={() => ask(suggestion)}
                type="button"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      </div>

      <form
        className="ask__form"
        onSubmit={(event) => {
          event.preventDefault()
          ask(value)
        }}
      >
        <span className="ask__prompt" aria-hidden="true">
          ❯
        </span>
        <input
          aria-label="Ask a question about this site"
          className="ask__input"
          onChange={(event) => setValue(event.target.value)}
          placeholder={`try ls projects/ or ask anything…`}
          type="text"
          value={value}
        />
        <button className="ask__send" disabled={busy} type="submit">
          send ↵
        </button>
      </form>
    </div>
  )
}
