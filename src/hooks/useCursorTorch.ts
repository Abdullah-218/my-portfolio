'use client'

import { useEffect } from 'react'

/**
 * Moves the cursor spotlight behind the page. The mask position eases toward
 * the pointer each frame, so the glow trails the cursor instead of snapping,
 * and it parks off-screen when the pointer leaves the window.
 */

const EASE = 0.18

export default function useCursorTorch() {
  useEffect(() => {
    const root = document.documentElement

    let targetX = window.innerWidth / 2
    let targetY = window.innerHeight / 2
    let currentX = targetX
    let currentY = targetY
    let frame = 0

    const apply = () => {
      root.style.setProperty('--mx', `${currentX}px`)
      root.style.setProperty('--my', `${currentY}px`)
    }
    apply()

    const tick = () => {
      currentX += (targetX - currentX) * EASE
      currentY += (targetY - currentY) * EASE
      apply()

      frame =
        Math.abs(targetX - currentX) > 0.5 || Math.abs(targetY - currentY) > 0.5
          ? requestAnimationFrame(tick)
          : 0
    }

    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick)
    }

    const onMove = (event: PointerEvent) => {
      targetX = event.clientX
      targetY = event.clientY
      wake()
    }

    const onLeave = () => {
      targetX = -9999
      targetY = -9999
      wake()
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerleave', onLeave)

    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerleave', onLeave)
      root.style.removeProperty('--mx')
      root.style.removeProperty('--my')
    }
  }, [])
}
