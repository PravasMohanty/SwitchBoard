import { motion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  Layers,
  LayoutGrid,
  Menu,
  X,
  Zap,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import heroBg from '../../assets/images/Ares.png'
import { BrandLogo } from '../../components/ui/BrandLogo'
import { GITHUB_REPO_URL } from '../../utils/constants'

const FEATURE_CARDS = [
  {
    title: 'Multi-Provider',
    description: 'Use Ollama, Gemini, OpenAI and more from one API.',
    icon: Layers,
    to: '/models',
  },
  {
    title: 'Model Routing',
    description: 'Prefix-based routing across local and cloud providers.',
    icon: Zap,
    to: '/docs',
  },
  {
    title: 'Evaluations',
    description: 'Benchmark and compare models with real metrics.',
    icon: BarChart3,
    to: '/evaluations',
  },
  {
    title: 'Playground',
    description: 'Test and prototype across models in a single place.',
    icon: LayoutGrid,
    to: '/playground',
  },
] as const

const NAV_LINKS = [
  { label: 'Home', to: '/', active: true },
  { label: 'Features', to: '#features', active: false },
  { label: 'Docs', to: '/docs', active: false },
  { label: 'Playground', to: '/playground', active: false },
] as const

function GitHubIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  )
}

export function Home() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const handleFeaturesClick = () => {
    setMobileMenuOpen(false)
    const el = document.getElementById('features')
    el?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050304] text-[#f4f1f2]">
      {/* User-provided background artwork (Ares.png) */}
      <img
        src={heroBg}
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full object-cover object-[center_42%] select-none"
      />

      {/* Atmospheric contrast gradients so copy stays ultra-legible while neon shines through */}
      <div
        className="pointer-events-none fixed inset-0 bg-[linear-gradient(90deg,rgba(4,2,3,0.9)_0%,rgba(4,2,3,0.72)_38%,rgba(4,2,3,0.22)_72%,rgba(4,2,3,0.34)_100%)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 bg-[linear-gradient(180deg,rgba(4,2,3,0.76)_0%,rgba(4,2,3,0.08)_22%,rgba(4,2,3,0.1)_68%,rgba(4,2,3,0.88)_100%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Top navigation bar */}
        <header className="w-full border-b border-white/[0.08] bg-[#070304]/45 backdrop-blur-md">
          <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
            <Link to="/" className="focus:outline-none">
              <BrandLogo />
            </Link>

            <nav className="hidden items-center gap-9 md:flex" aria-label="Landing Navigation">
              {NAV_LINKS.map((item) =>
                item.to === '#features' ? (
                  <button
                    key={item.label}
                    type="button"
                    onClick={handleFeaturesClick}
                    className="relative py-6 text-sm font-medium text-zinc-300 transition-colors hover:text-white cursor-pointer"
                  >
                    {item.label}
                  </button>
                ) : (
                  <Link
                    key={item.label}
                    to={item.to}
                    className={`relative py-6 text-sm font-medium transition-colors ${
                      item.active ? 'text-white' : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                    {item.active && (
                      <span className="absolute bottom-0 left-1/2 h-[3px] w-16 -translate-x-1/2 rounded-full bg-[#ff2a38] shadow-[0_0_14px_rgba(255,42,56,0.95)]" />
                    )}
                  </Link>
                ),
              )}
            </nav>

            <div className="hidden md:block">
              <Link
                to="/overview"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#ef1f2d]/75 bg-[#1a0709]/60 px-5 text-sm font-medium text-white shadow-[0_0_20px_rgba(239,31,45,0.22)] transition-all hover:border-[#ff4450] hover:bg-[#ef1f2d]/20 hover:shadow-[0_0_26px_rgba(239,31,45,0.38)]"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4 text-[#ff4d58]" />
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="rounded-lg border border-white/15 bg-black/40 p-2 text-zinc-200 md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {mobileMenuOpen && (
            <div className="border-t border-white/[0.08] bg-[#090405]/95 px-5 py-4 md:hidden">
              <div className="flex flex-col gap-2">
                <Link
                  to="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg bg-[#ef1f2d]/15 px-3 py-2 text-sm font-medium text-white"
                >
                  Home
                </Link>
                <button
                  type="button"
                  onClick={handleFeaturesClick}
                  className="rounded-lg px-3 py-2 text-left text-sm font-medium text-zinc-300 hover:bg-white/5 cursor-pointer"
                >
                  Features
                </button>
                <Link
                  to="/docs"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 hover:bg-white/5"
                >
                  Docs
                </Link>
                <Link
                  to="/playground"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 hover:bg-white/5"
                >
                  Playground
                </Link>
                <Link
                  to="/overview"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-2 inline-flex h-10 items-center justify-center gap-2 rounded-lg sb-btn-primary text-sm font-medium text-white"
                >
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}
        </header>

        {/* Hero & Feature Cards container */}
        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-between px-5 pb-10 pt-14 sm:px-8 sm:pt-20 lg:px-12 lg:pb-12 lg:pt-24">
          <div className="max-w-2xl">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="inline-flex items-center gap-2.5 rounded-full border border-white/16 bg-black/50 px-4 py-1.5 backdrop-blur-md"
            >
              <span className="h-[2px] w-3.5 rounded-full bg-[#ff2a38] shadow-[0_0_8px_#ff2a38]" />
              <span className="text-[11px] font-medium tracking-[0.18em] text-zinc-200 uppercase">
                LLM Infrastructure Platform
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: 'easeOut' }}
              className="mt-7 font-display text-5xl font-bold tracking-[0.01em] leading-[1.04] sm:text-6xl lg:text-[74px]"
            >
              <span className="bg-gradient-to-b from-white via-zinc-100 to-zinc-300 bg-clip-text text-transparent">
                Switch
              </span>
              <span className="text-[#ff2332] drop-shadow-[0_0_28px_rgba(255,35,50,0.45)]">
                Board
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.16, ease: 'easeOut' }}
              className="mt-5 max-w-lg text-lg leading-relaxed text-zinc-200/90 sm:text-[21px] sm:leading-[1.48]"
            >
              A unified interface to run, route, evaluate and manage LLMs — local or cloud.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.24, ease: 'easeOut' }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <Link
                to="/overview"
                className="sb-btn-primary inline-flex h-12 items-center gap-2.5 rounded-lg px-7 text-[15px] font-medium text-white"
              >
                <span>Open Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="sb-btn-ghost inline-flex h-12 items-center gap-2.5 rounded-lg px-6 text-[15px] font-medium text-zinc-100"
              >
                <GitHubIcon className="h-5 w-5" />
                <span>GitHub</span>
              </a>
            </motion.div>
          </div>

          {/* 4 bottom feature cards */}
          <section
            id="features"
            aria-label="Platform Features"
            className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-24 lg:grid-cols-4 lg:gap-5"
          >
            {FEATURE_CARDS.map((card, index) => {
              const Icon = card.icon
              return (
                <motion.div
                  key={card.title}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.28 + index * 0.06, ease: 'easeOut' }}
                >
                  <Link
                    to={card.to}
                    className="sb-feature-card group flex h-full items-start gap-4 rounded-xl p-5"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#ef1f2d]/35 bg-[#360b10]/75 text-[#ff3845] shadow-[0_0_16px_rgba(239,31,45,0.2)] transition-transform duration-200 group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-[15px] font-semibold text-white transition-colors group-hover:text-[#ffdadf]">
                        {card.title}
                      </h2>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-300/80">
                        {card.description}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              )
            })}
          </section>
        </main>
      </div>
    </div>
  )
}
