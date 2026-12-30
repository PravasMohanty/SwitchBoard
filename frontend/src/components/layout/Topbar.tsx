import { Menu } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BrandLogo } from '../ui/BrandLogo'

interface TopbarProps {
  onOpenSidebar: () => void
}

export function Topbar({ onOpenSidebar }: TopbarProps) {
  return (
    <div className="sticky top-0 z-30 flex items-center justify-between border-b border-white/[0.08] bg-[#070304]/90 px-4 py-3 backdrop-blur-md lg:hidden">
      <Link to="/">
        <BrandLogo size="sm" showSubtitle />
      </Link>
      <button
        type="button"
        onClick={onOpenSidebar}
        aria-label="Open navigation menu"
        className="rounded-lg border border-white/12 bg-white/[0.04] p-2 text-zinc-200 hover:border-[#ef1f2d]/50 cursor-pointer"
      >
        <Menu className="h-5 w-5" />
      </button>
    </div>
  )
}
