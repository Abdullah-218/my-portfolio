import Link from 'next/link'

type Props = {
  path: string
  meta?: string
}

export default function Breadcrumb({ path, meta }: Props) {
  return (
    <div className="crumb">
      <Link href="/" className="crumb__home">
        ~
      </Link>
      <span className="crumb__sep">/</span>
      <span className="crumb__current">{path}</span>
      {meta ? (
        <>
          <span className="crumb__sep">·</span>
          <span>{meta}</span>
        </>
      ) : null}
    </div>
  )
}
