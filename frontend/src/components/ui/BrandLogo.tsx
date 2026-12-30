interface BrandLogoProps {
  className?: string
  showText?: boolean
  showSubtitle?: boolean
  size?: 'sm' | 'md'
}

export function BrandLogo({
  className = '',
  showText = true,
  showSubtitle = false,
  size = 'md',
}: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8'
  const textSize = size === 'sm' ? 'text-[17px]' : 'text-[20px]'

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className={`${iconSize} shrink-0 drop-shadow-[0_0_12px_rgba(239,31,45,0.55)]`}
        aria-hidden="true"
      >
        <path
          d="M9 12.2L20.5 5.5L31.5 11.8L25.5 15.3L20.5 12.4L15.1 15.5L31 24.7V30.8L19.5 37.5L8.5 31.2L14.5 27.7L19.5 30.6L24.9 27.5L9 18.3V12.2Z"
          fill="#ef1f2d"
        />
        <path
          d="M20.5 5.5L31.5 11.8L25.5 15.3L20.5 12.4L15.1 15.5L9 12.2L20.5 5.5Z"
          fill="#ff4d58"
        />
      </svg>

      {showText && (
        <div className="flex flex-col leading-none">
          <span
            className={`${textSize} font-display font-semibold tracking-tight text-white`}
          >
            Switch<span className={showSubtitle ? 'text-[#ff3845]' : 'text-white'}>Board</span>
          </span>
          {showSubtitle && (
            <span className="mt-1 text-[11px] font-medium tracking-[0.04em] text-zinc-400">
              LLM Gateway
            </span>
          )}
        </div>
      )}
    </div>
  )
}
