import type { ReactNode } from 'react'

type BadgeVariant = 'neutral' | 'success' | 'danger' | 'crimson' | 'warning' | 'methodGet' | 'methodPost'

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-white/[0.06] text-zinc-200 border-white/15',
  success: 'bg-[#12311f]/80 text-[#5ce889] border-[#267347]/70',
  danger: 'bg-[#3d0d13]/80 text-[#ff737d] border-[#991f2a]/70',
  crimson: 'bg-[#2a0a0f]/85 text-[#ff8a92] border-[#ef1f2d]/45',
  warning: 'bg-[#3b290c]/80 text-[#fbbf24] border-[#8c6216]/70',
  methodGet: 'bg-[#0c2d1d]/90 text-[#49d97d] border-[#216e42]/80 font-mono',
  methodPost: 'bg-[#3c0f15]/90 text-[#ff6c76] border-[#9c2330]/80 font-mono',
}

interface BadgeProps {
  children: ReactNode
  variant?: BadgeVariant
  className?: string
  dot?: boolean
}

export function Badge({
  children,
  variant = 'neutral',
  className = '',
  dot = false,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            variant === 'success'
              ? 'bg-[#42d674]'
              : variant === 'danger'
                ? 'bg-[#ff3845]'
                : variant === 'warning'
                  ? 'bg-[#fbbf24]'
                  : 'bg-zinc-300'
          }`}
        />
      )}
      {children}
    </span>
  )
}
