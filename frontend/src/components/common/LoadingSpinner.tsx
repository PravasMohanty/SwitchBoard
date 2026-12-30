import { Loader2 } from 'lucide-react'

interface LoadingSpinnerProps {
  label?: string
  size?: 'sm' | 'md'
  className?: string
}

export function LoadingSpinner({
  label,
  size = 'md',
  className = '',
}: LoadingSpinnerProps) {
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'
  return (
    <div className={`inline-flex items-center gap-2 text-zinc-400 ${className}`}>
      <Loader2 className={`${iconClass} animate-spin text-[#ff3845]`} />
      {label && <span className="text-sm">{label}</span>}
    </div>
  )
}
