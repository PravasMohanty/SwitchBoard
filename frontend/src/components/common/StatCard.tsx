import type { ReactNode } from 'react'

interface StatCardProps {
  icon: ReactNode
  label: string
  value: ReactNode
  badge?: ReactNode
  valueClassName?: string
  iconClassName?: string
}

export function StatCard({
  icon,
  label,
  value,
  badge,
  valueClassName = 'text-white',
  iconClassName = 'text-[#ff3845]',
}: StatCardProps) {
  return (
    <div className="sb-kpi flex items-center gap-4 rounded-xl px-5 py-4 transition-transform duration-150 hover:-translate-y-0.5">
      <div
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#ef1f2d]/12 border border-[#ef1f2d]/28 ${iconClassName}`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-zinc-400">{label}</p>
        <div className="mt-1 flex flex-wrap items-baseline gap-2">
          <span
            className={`text-2xl font-semibold tracking-tight leading-none ${valueClassName}`}
          >
            {value}
          </span>
          {badge}
        </div>
      </div>
    </div>
  )
}
