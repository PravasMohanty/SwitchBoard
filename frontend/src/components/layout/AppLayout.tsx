import { useState, type ReactNode } from 'react'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

interface AppLayoutProps {
  children: ReactNode
  fullBleed?: boolean
}

export function AppLayout({ children, fullBleed = false }: AppLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="sb-dashboard-bg relative flex min-h-screen w-full text-[#f4f1f2]">
      {/* Subtle top-right diagonal red laser streak matching mockups */}
      <div
        className="pointer-events-none fixed right-0 top-0 h-[2px] w-[42vw] origin-right rotate-[20deg] bg-gradient-to-l from-[#ff2e3c]/80 via-[#ef1f2d]/30 to-transparent"
        aria-hidden="true"
      />

      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenSidebar={() => setMobileOpen(true)} />
        <main
          className={
            fullBleed
              ? 'flex-1 min-w-0 overflow-hidden px-4 py-5 sm:px-6 lg:px-7 lg:py-6'
              : 'mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-9 lg:py-7'
          }
        >
          {children}
        </main>
      </div>
    </div>
  )
}
