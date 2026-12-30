import type { InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
}

export function Input({ label, className = '', id, ...rest }: InputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={id} className="text-xs font-medium text-zinc-300">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`h-10 w-full rounded-lg border border-white/14 bg-[#0b0607]/90 px-3.5 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-[#ef1f2d]/75 focus:ring-1 focus:ring-[#ef1f2d]/35 ${className}`}
        {...rest}
      />
    </div>
  )
}
