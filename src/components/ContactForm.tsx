'use client'

import { useState } from 'react'

type State = 'idle' | 'sending' | 'sent' | 'error'

export default function ContactForm() {
  const [state, setState] = useState<State>('idle')
  const [message, setMessage] = useState('')

  const busy = state === 'sending' || state === 'sent'

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setState('sending')
    setMessage('')

    try {
      const response = await fetch('/forms/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.get('name'),
          email: data.get('email'),
          message: data.get('message'),
          company: data.get('company'),
        }),
      })

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string }
        throw new Error(body.error ?? 'Something went wrong.')
      }

      form.reset()
      setState('sent')
    } catch (error) {
      setState('error')
      setMessage(error instanceof Error ? error.message : 'Something went wrong.')
    }
  }

  return (
    <form className="form contact-form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="contact-name">
          name <span className="req">*</span>
        </label>
        <input id="contact-name" name="name" required autoComplete="name" disabled={busy} />
      </div>
      <div className="field">
        <label htmlFor="contact-email">
          email <span className="req">*</span>
        </label>
        <input
          id="contact-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          disabled={busy}
        />
      </div>
      <div className="field">
        <label htmlFor="contact-message">
          message <span className="req">*</span>
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          minLength={10}
          maxLength={2000}
          rows={6}
          placeholder="What are you building?"
          disabled={busy}
        />
      </div>

      <div className="honeypot" aria-hidden="true">
        <label htmlFor="contact-company">company</label>
        <input id="contact-company" name="company" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="form__footer">
        <span className="form__note">protected · rate-limited</span>
        <button className="button" type="submit" disabled={busy}>
          {state === 'sending' ? 'sending…' : '→ send message'}
        </button>
      </div>

      {state === 'sent' ? (
        <p className="status status--ok" role="status">
          ● message queued — you&apos;ll hear back within 24h.
        </p>
      ) : null}
      {state === 'error' ? (
        <p className="status status--error" role="alert">
          ✕ {message}
        </p>
      ) : null}
    </form>
  )
}
