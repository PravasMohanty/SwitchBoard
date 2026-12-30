import { Cpu } from 'lucide-react'

interface ProviderIconProps {
  provider: string
  modelId?: string
  className?: string
}

/**
 * Lightweight inline SVG marks for providers/models.
 * Swap with official brand SVG/PNG files in src/assets/icons/ if desired.
 */
export function ProviderIcon({
  provider,
  modelId = '',
  className = 'h-5 w-5',
}: ProviderIconProps) {
  const key = provider.toLowerCase()
  const modelKey = modelId.toLowerCase()

  if (modelKey.startsWith('qwen') && key === 'ollama') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" aria-hidden="true">
        <path
          d="M12 2.5L20 7.1V16.9L12 21.5L4 16.9V7.1L12 2.5Z"
          fill="rgba(139,92,246,0.22)"
          stroke="#9b7cff"
          strokeWidth="1.6"
        />
        <path
          d="M9 10.2C9 8.5 10.3 7.5 12 7.5C13.8 7.5 15 8.6 15 10.3C15 12 13.7 13.1 12 13.1C10.3 13.1 9 12 9 10.2Z"
          stroke="#c4b5fd"
          strokeWidth="1.6"
        />
        <path d="M13.6 12.2L16 15.2" stroke="#c4b5fd" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    )
  }

  if (key === 'ollama') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" aria-hidden="true">
        <path
          d="M8.5 9V5.8C8.5 4.8 9.2 4 10 4C10.8 4 11.4 4.7 11.4 5.7V8.2H12.6V5.7C12.6 4.7 13.2 4 14 4C14.8 4 15.5 4.8 15.5 5.8V9C17.2 9.8 18.2 11.7 18.2 14C18.2 17.5 15.6 20 12 20C8.4 20 5.8 17.5 5.8 14C5.8 11.7 6.8 9.8 8.5 9Z"
          stroke="#f4f1f2"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <circle cx="9.8" cy="13.4" r="0.9" fill="#f4f1f2" />
        <circle cx="14.2" cy="13.4" r="0.9" fill="#f4f1f2" />
        <path
          d="M10.8 16.2C11.2 16.6 12.8 16.6 13.2 16.2"
          stroke="#f4f1f2"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    )
  }

  if (key === 'gemini' || key === 'google') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="sb-gemini-grad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4285F4" />
            <stop offset="50%" stopColor="#9B72CB" />
            <stop offset="100%" stopColor="#D96570" />
          </linearGradient>
        </defs>
        <path
          d="M12 2.5C12.7 7.8 16.2 11.3 21.5 12C16.2 12.7 12.7 16.2 12 21.5C11.3 16.2 7.8 12.7 2.5 12C7.8 11.3 11.3 7.8 12 2.5Z"
          fill="url(#sb-gemini-grad)"
        />
      </svg>
    )
  }

  if (key === 'openai') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0`} fill="none" aria-hidden="true">
        <path
          d="M12 3.2C14.3 3.2 16.2 4.6 17 6.6C19.1 6.9 20.8 8.7 20.8 11C20.8 12.4 20.1 13.6 19.1 14.4C19.3 16.6 17.8 18.8 15.5 19.3C14.4 20.3 13 20.8 11.5 20.8C9.2 20.8 7.3 19.4 6.5 17.4C4.4 17.1 2.7 15.3 2.7 13C2.7 11.6 3.4 10.4 4.4 9.6C4.2 7.4 5.7 5.2 8 4.7C9.1 3.7 10.5 3.2 12 3.2Z"
          stroke="#f4f1f2"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="2.7" stroke="#f4f1f2" strokeWidth="1.5" />
      </svg>
    )
  }

  return <Cpu className={`${className} shrink-0 text-[#ff4d58]`} />
}
