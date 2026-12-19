import Link from 'next/link'

export default function PostLoading() {
  return (
    <>
      <Link className="back-link" href="/blog">
        ← cd ../blog
      </Link>
      <div className="detail-layout">
        <div className="detail-main">
          <p className="empty">{'// loading post…'}</p>
        </div>
      </div>
    </>
  )
}
