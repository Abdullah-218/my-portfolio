type Props = {
  name: string
  email: string
  githubUrl?: string | null
  linkedinUrl?: string | null
}

export default function SiteFooter({ name, email, githubUrl, linkedinUrl }: Props) {
  return (
    <footer className="site-footer">
      <div className="shell site-footer__inner">
        <p>
          © {new Date().getFullYear()} {name}
          <span className="faint">.dev</span>
        </p>
        <div className="site-footer__links">
          <a href={`mailto:${email}`}>email</a>
          {githubUrl ? (
            <a href={githubUrl} target="_blank" rel="noreferrer">
              github
            </a>
          ) : null}
          {linkedinUrl ? (
            <a href={linkedinUrl} target="_blank" rel="noreferrer">
              linkedin
            </a>
          ) : null}
        </div>
      </div>
    </footer>
  )
}
