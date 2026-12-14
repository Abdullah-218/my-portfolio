import { RichText } from '@payloadcms/richtext-lexical/react'
import type { ComponentProps } from 'react'

type Props = {
  data: ComponentProps<typeof RichText>['data'] | null | undefined
  className?: string
  dropCap?: boolean
}

export default function RichTextContent({ data, className, dropCap = false }: Props) {
  if (!data) return null
  const classes = ['prose', dropCap ? 'prose--dropcap' : '', className]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={classes}>
      <RichText data={data} />
    </div>
  )
}
