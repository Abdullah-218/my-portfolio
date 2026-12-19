import Link from 'next/link'

export default function ProjectLoading() {
  return (
    <>
      <Link className="back-link" href="/projects">
        ← cd ../projects
      </Link>
      <div className="detail-layout">
        <div className="detail-main">
          <p className="empty">{'// loading project…'}</p>
        </div>
      </div>
    </>
  )
}
