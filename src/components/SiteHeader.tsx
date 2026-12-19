'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import ThemeToggle from './ThemeToggle'
import { GithubIcon, LinkedinIcon, MailIcon } from './icons'

type Props = {
  name: string
  githubUrl?: string | null
  linkedinUrl?: string | null
  email?: string | null
}

const links = [
  { href: '/', label: 'home' },
  { href: '/projects', label: 'projects' },
  { href: '/contact', label: 'contact' },
  { href: '/blog', label: 'blog' },
  { href: '/about', label: 'about' },
  { href: '/recommendations', label: 'recommendations' },
]

export default function SiteHeader({ name, githubUrl, linkedinUrl, email }: Props) {
  const pathname = usePathname()

  const isActive = (href: string) =>
    href === '/'
      ? !pathname || pathname === '/' || pathname === '/index'
      : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <header className="site-header">
      <div className="shell site-header__inner">
        <div className="site-header__start">
          <Link href="/" className="brand" aria-label={`${name} home`}>
            <span className="brand__mark" aria-hidden="true" />
            <span className="brand__name">{name}</span>
            <span className="brand__tld">.dev</span>
          </Link>
          <ThemeToggle />
        </div>

        <nav className="nav" aria-label="Primary">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={isActive(link.href) ? 'nav__link nav__link--active' : 'nav__link'}
              aria-current={isActive(link.href) ? 'page' : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="site-header__actions">
          {githubUrl ? (
            <a
              aria-label="GitHub"
              className="icon-button"
              href={githubUrl}
              rel="noreferrer"
              target="_blank"
            >
              <GithubIcon size={16} />
            </a>
          ) : null}
          {linkedinUrl ? (
            <a
              aria-label="LinkedIn"
              className="icon-button"
              href={linkedinUrl}
              rel="noreferrer"
              target="_blank"
            >
              <LinkedinIcon size={16} />
            </a>
          ) : null}
          {email ? (
            <a aria-label="Email" className="icon-button" href={`mailto:${email}`}>
              <MailIcon size={16} />
            </a>
          ) : null}
        </div>
      </div>
    </header>
  )
}
