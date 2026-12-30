export function formatLatencySeconds(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || Number.isNaN(ms)) return '—'
  return `${(ms / 1000).toFixed(2)} s`
}

export function formatScore(score: number | null | undefined): string {
  if (score === null || score === undefined || Number.isNaN(score)) return '—'
  return score.toFixed(3)
}

export function formatTimestamp(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date).replace(',', ' ·')
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  if (Number.isNaN(diffMs) || diffMs < 45_000) return 'Now'
  const mins = Math.floor(diffMs / 60_000)
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export function estimateTokens(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return Math.max(1, Math.ceil(trimmed.length / 4))
}

export function extractErrorMessage(err: unknown): string {
  if (!err) return 'An unexpected error occurred.'
  if (typeof err === 'string') return err
  if (err instanceof Error) return err.message
  return 'Request failed. Please check that the SwitchBoard backend is running.'
}

export function inferBenchmarkNameFromExperiment(name: string): string {
  const lowered = name.toLowerCase()
  if (lowered.includes('reason')) return 'Reasoning'
  if (lowered.includes('research')) return 'Research'
  if (lowered.includes('coding') || lowered.includes('code')) return 'Coding'
  if (lowered.includes('data') || lowered.includes('math')) return 'Data Analysis'
  if (lowered.includes('writing') || lowered.includes('comm')) return 'Writing'
  return name
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`
}

export function startTimer(): () => number {
  const start = performance.now()
  return () => performance.now() - start
}
