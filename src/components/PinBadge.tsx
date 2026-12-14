import { PinIcon } from './icons'

/** "Pinned" marker shown on cards and rows the admin pinned to the top. */
export default function PinBadge({ className }: { className?: string }) {
  return (
    <span className={className ? `pin-badge ${className}` : 'pin-badge'} title="Pinned by admin">
      <PinIcon size={11} />
      pinned
    </span>
  )
}
