'use client'

import { useState } from 'react'

import { GithubIcon, LinkedinIcon } from './icons'

type Props = {
  verifiedAs: string | null
  oauthError?: string | null
}

type State = 'idle' | 'sending' | 'sent' | 'error'

export default function RecommendationForm({ verifiedAs, oauthError }: Props) {
  const [state, setState] = useState<State>('idle')
  const [message, setMessage] = useState('')

  if (!verifiedAs) {
    return (
      <div className="card signin-card">
        <p className="signin-card__label">sign in to verify your identity</p>

        {oauthError ? (
          <p className="status status--error" role="alert">
            {oauthError}
          </p>
        ) : null}

        <div className="signin-card__actions">
          <a className="oauth-button" href="/oauth/github/start">
            <GithubIcon />
            continue with github
          </a>
          <a className="oauth-button" href="/oauth/linkedin/start">
            <LinkedinIcon />
            continue with linkedin
          </a>
        </div>
      </div>
    )
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setState('sending')
    setMessage('')

    try {
      const response = await fetch('/forms/recommendation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ comment: new FormData(form).get('comment') }),
      })
      const body = (await response.json().catch(() => ({}))) as { error?: string }

      if (!response.ok) throw new Error(body.error ?? 'Something went wrong.')

      form.reset()
      setState('sent')
    } catch (error) {
      setState('error')
      setMessage(error instanceof Error ? error.message : 'Something went wrong.')
    }
  }

  return (
    <form className="card vouch-form form" onSubmit={onSubmit}>
      <p className="status status--ok">
        ● signed in as {verifiedAs}{' '}
        <a className="vouch-form__signout" href="/oauth/logout">
          sign out
        </a>
      </p>

      <div className="field">
        <label htmlFor="recommendation">your words</label>
        <textarea
          id="recommendation"
          name="comment"
          rows={5}
          minLength={20}
          maxLength={1200}
          placeholder="Abdullah is a thoughtful engineer who…"
          required
          disabled={state === 'sent'}
        />
      </div>

      <div className="form__footer">
        <span className="form__note">reviewed before publishing</span>
        <button className="button" type="submit" disabled={state === 'sending' || state === 'sent'}>
          {state === 'sending' ? 'submitting…' : '→ submit for review'}
        </button>
      </div>

      {state === 'sent' ? (
        <p className="status status--ok" role="status">
          ● recommendation submitted, thanks. it will appear once reviewed.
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
