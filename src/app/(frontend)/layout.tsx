import type { Metadata } from 'next'
import { Geist, JetBrains_Mono } from 'next/font/google'
import Script from 'next/script'
import React from 'react'

import Background from '@/components/Background'
import SiteFooter from '@/components/SiteFooter'
import SiteHeader from '@/components/SiteHeader'
import { getClient } from '@/lib/payload'

const geist = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  display: 'swap',
})

const themeScript = `
try {
  var stored = localStorage.getItem('theme');
  if (stored === 'light' || stored === 'dark') {
    document.documentElement.dataset.theme = stored;
  }
} catch (e) {}
`

export async function generateMetadata(): Promise<Metadata> {
  const payload = await getClient()
  const settings = await payload.findGlobal({ slug: 'site-settings' })

  const name = settings.name || 'Abdullah'
  // The headline can be a long "role | focus | focus" line; the tab title keeps just the role.
  const role = (settings.headline || '').split('|')[0].trim() || 'Full-stack developer'
  const title = settings.metaTitle || `${name} — ${role}`
  const description =
    settings.metaDescription ||
    settings.tagline ||
    'Full-stack developer building production systems end to end.'

  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

  return {
    metadataBase: new URL(base),
    title: { default: title, template: `%s · ${name}` },
    description,
    alternates: { canonical: '/' },
    icons: {
      // Static exports of the logo (public/favicon*). Safari only renders a
      // favicon it can store, so every size is declared with a real `sizes`
      // value and the files are served from /public with a Content-Length —
      // the dynamic CMS media URL did not show up in Safari tabs.
      icon: [
        { url: '/favicon-32x32.png?v=2', type: 'image/png', sizes: '32x32' },
        { url: '/favicon-16x16.png?v=2', type: 'image/png', sizes: '16x16' },
        { url: '/favicon.ico?v=2', type: 'image/x-icon' },
      ],
      shortcut: ['/favicon.ico?v=2'],
      apple: [{ url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' }],
    },
    openGraph: { title, description, type: 'website', url: '/' },
    twitter: { card: 'summary_large_image', title, description },
    robots: { index: true, follow: true },
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const payload = await getClient()
  const settings = await payload.findGlobal({ slug: 'site-settings' })

  const name = settings.name || 'Abdullah'

  return (
    <html
      lang="en"
      data-theme="dark"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geist.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        {/* eslint-disable-next-line @next/next/no-css-tags */}
        <link rel="stylesheet" href="/assets/styles.css?v=79" />
        <Script id="theme-init" strategy="beforeInteractive">
          {themeScript}
        </Script>
      </head>
      <body>
        <Background />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteHeader
          name={name}
          email={settings.email}
          githubUrl={settings.githubUrl}
          linkedinUrl={settings.linkedinUrl}
        />
        <main id="main" className="shell">
          {children}
        </main>
        <SiteFooter
          name={name}
          email={settings.email}
          githubUrl={settings.githubUrl}
          linkedinUrl={settings.linkedinUrl}
        />
      </body>
    </html>
  )
}
