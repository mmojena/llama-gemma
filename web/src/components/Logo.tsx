import { Sparkles } from 'lucide-react'

export function Logo({ size = 'md' }: { size?: 'md' | 'lg' }) {
  const box = size === 'lg' ? 'size-12 rounded-2xl' : 'size-8 rounded-lg'
  const icon = size === 'lg' ? 'size-6' : 'size-4'
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center bg-linear-to-br from-primary to-[oklch(0.45_0.11_200)] text-primary-foreground shadow-sm ${box}`}
    >
      <Sparkles className={icon} />
    </span>
  )
}
