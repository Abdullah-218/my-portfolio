'use client'

import { MoonIcon, SunIcon } from './icons'

export default function ThemeToggle() {
  function toggle() {
    const current = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
    const next = current === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('theme', next)
    } catch {
      // storage can be blocked; the theme still applies for this page view
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label="Toggle color theme"
      title="Toggle color theme"
    >
      <span className="theme-icon theme-icon--sun" aria-hidden="true">
        <SunIcon />
      </span>
      <span className="theme-icon theme-icon--moon" aria-hidden="true">
        <MoonIcon />
      </span>
    </button>
  )
}
