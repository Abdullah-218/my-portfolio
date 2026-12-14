'use client'

import useCursorTorch from '@/hooks/useCursorTorch'

export default function Background() {
  useCursorTorch()

  return (
    <>
      <div className="bg-layer bg-grid" aria-hidden="true" />
      <div className="bg-layer bg-dots-base" aria-hidden="true" />
      <div className="bg-layer bg-dots-torch" aria-hidden="true" />
      <div className="bg-layer bg-vignette" aria-hidden="true" />
    </>
  )
}
