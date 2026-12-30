import { BarChart3, BookOpen, Home, Layers, MessageSquareText, X } from 'lucide-react'
import { Link, NavLink } from 'react-router-dom'
import { useGateway } from '../../hooks/useGateway'
import { APP_VERSION } from '../../utils/constants'
import { BrandLogo } from '../ui/BrandLogo'

const NAV_ITEMS = [
  { to: '/overview', label: 'Overview', icon: Home },
  { to: '/playground', label: 'Playground', icon: MessageSquareText },
  { to: '/models', label: 'Models', icon: Layers },
  { to: '/evaluations', label: 'Evaluations', icon: BarChart3 },
] as const

interface SidebarProps {
  mobileOpen: boolean
  onClose: () => void
}

export function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const { apiOnline, healthChecking, healthMessage, refreshHealth } = useGateway()

  const content = (
    <aside className="relative flex h-full w-64 shrink-0 flex-col justify-between overflow-hidden border-r border-white/[0.08] bg-[#070304]/95 px-4 py-6">
      {/* Subtle bottom-left red ambient streak matching mockup */}
      <div
        className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-[#ef1f2d]/22 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-12 -left-12 h-[2px] w-72 rotate-[26deg] bg-gradient-to-r from-[#ff3845] via-[#ef1f2d]/70 to-transparent opacity-70 blur-[0.5px]"
        aria-hidden="true"
      />

      <div className="relative z-10">
        <div className="mb-8 flex items-center justify-between px-2">
          <Link to="/" onClick={onClose} className="focus:outline-none">
            <BrandLogo showSubtitle />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex flex-col gap-1.5" aria-label="Main Navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'sb-nav-active text-white'
                    : 'border border-transparent text-zinc-300/85 hover:bg-white/[0.05] hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                      isActive ? 'text-[#ff4d58]' : 'text-zinc-400 group-hover:text-zinc-200'
                    }`}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}

          <div className="my-3 border-t border-white/[0.07]" />

          <NavLink
            to="/docs"
            onClick={onClose}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? 'sb-nav-active text-white'
                  : 'border border-transparent text-zinc-400 hover:bg-white/[0.05] hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <BookOpen
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    isActive ? 'text-[#ff4d58]' : 'text-zinc-500 group-hover:text-zinc-200'
                  }`}
                />
                <span>API Docs</span>
              </>
            )}
          </NavLink>
        </nav>
      </div>

      {/* Bottom API status box */}
      <button
        type="button"
        onClick={() => void refreshHealth()}
        title={healthMessage}
        className="relative z-10 w-full rounded-xl border border-[#ef1f2d]/45 bg-[#0e0607]/90 px-4 py-3 text-left shadow-[0_0_24px_rgba(239,31,45,0.14)] transition-colors hover:border-[#ff3845]/75 cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              healthChecking
                ? 'animate-pulse bg-amber-400'
                : apiOnline
                  ? 'bg-[#42d674] shadow-[0_0_8px_#42d674]'
                  : 'bg-[#ff3845] shadow-[0_0_8px_#ff3845]'
            }`}
          />
          <span
            className={`text-xs font-semibold tracking-wider ${
              healthChecking
                ? 'text-amber-300'
                : apiOnline
                  ? 'text-[#49d97d]'
                  : 'text-[#ff6c76]'
            }`}
          >
            {healthChecking ? 'CHECKING…' : apiOnline ? 'API ONLINE' : 'API OFFLINE'}
          </span>
        </div>
        <p className="mt-1 font-mono text-xs text-zinc-400">{APP_VERSION}</p>
      </button>
    </aside>
  )

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block lg:h-screen lg:sticky lg:top-0">{content}</div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  )
}
