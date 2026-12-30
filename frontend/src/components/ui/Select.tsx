import { ChevronDown } from 'lucide-react'
import type { SelectHTMLAttributes } from 'react'

export interface SelectOption {
  value: string
  label: string
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  options: SelectOption[]
}

export function Select({
  label,
  options,
  className = '',
  id,
  ...rest
}: SelectProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-xs font-medium text-zinc-300">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          id={id}
          className={`h-10 w-full appearance-none rounded-lg border border-white/14 bg-[#0b0607]/90 pl-3.5 pr-9 text-sm text-white outline-none transition-colors focus:border-[#ef1f2d]/75 focus:ring-1 focus:ring-[#ef1f2d]/35 cursor-pointer disabled:opacity-50 ${className}`}
          {...rest}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
      </div>
    </div>
  )
}
