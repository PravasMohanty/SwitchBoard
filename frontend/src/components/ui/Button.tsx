import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outlineCrimson' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  children: ReactNode
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary: 'sb-btn-primary text-white font-medium',
  secondary:
    'bg-white/[0.06] text-zinc-100 border border-white/14 hover:bg-white/[0.11] hover:border-white/28 transition-colors',
  ghost: 'sb-btn-ghost text-zinc-200',
  outlineCrimson:
    'bg-[#19090b]/80 text-white border border-[#ef1f2d]/65 hover:bg-[#ef1f2d]/16 hover:border-[#ff3845] shadow-[0_0_16px_rgba(239,31,45,0.16)] transition-all',
  danger:
    'bg-[#330b10] text-[#ff8a92] border border-[#b01f2c]/60 hover:bg-[#491017] hover:text-white transition-colors',
}

const SIZE_STYLES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-lg gap-2',
  lg: 'h-11 px-6 text-sm rounded-lg gap-2',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff3845]/70 ${VARIANT_STYLES[variant]} ${SIZE_STYLES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
