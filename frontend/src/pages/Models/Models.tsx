import {
  ArrowRight,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Play,
  Radio,
  Search,
  Server,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { EmptyState } from '../../components/common/EmptyState'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { PageHeader } from '../../components/common/PageHeader'
import { StatCard } from '../../components/common/StatCard'
import { AppLayout } from '../../components/layout/AppLayout'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ProviderIcon } from '../../components/ui/ProviderIcon'
import { useGateway } from '../../hooks/useGateway'
import { useModels } from '../../hooks/useModels'
import {
  getModelMetadata,
  getProviderLabel,
  getProviderShortLabel,
} from '../../utils/constants'
import { formatLatencySeconds, formatTimestamp } from '../../utils/formatters'

export function Models() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { usageStats, evaluations, refreshModels } = useGateway()
  const { models, providers, loading, error, lastUpdatedAt } = useModels()

  const [query, setQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [selectedId, setSelectedId] = useState<string>(searchParams.get('selected') || '')

  const paramId = searchParams.get('selected')
  const effectiveSelectedId =
    selectedId && models.some((m) => m.id === selectedId)
      ? selectedId
      : paramId && models.some((m) => m.id === paramId)
        ? paramId
        : (models[0]?.id ?? '')

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase()
    return models.filter((model) => {
      const matchesProvider =
        activeFilter === 'all' || model.owned_by.toLowerCase() === activeFilter.toLowerCase()
      const meta = getModelMetadata(model.id, model.owned_by)
      const matchesQuery =
        !q ||
        model.id.toLowerCase().includes(q) ||
        model.owned_by.toLowerCase().includes(q) ||
        meta.description.toLowerCase().includes(q)
      return matchesProvider && matchesQuery
    })
  }, [models, query, activeFilter])

  const groupedFiltered = useMemo(() => {
    const groups = new Map<string, typeof models>()
    for (const model of filteredModels) {
      const existing = groups.get(model.owned_by) ?? []
      existing.push(model)
      groups.set(model.owned_by, existing)
    }
    return Array.from(groups.entries())
  }, [filteredModels])

  const selectedModel =
    models.find((m) => m.id === effectiveSelectedId) ?? filteredModels[0] ?? null
  const selectedMeta = selectedModel
    ? getModelMetadata(selectedModel.id, selectedModel.owned_by)
    : null

  // Combine real browser playground usage + backend in-memory evaluation results
  const selectedStats = useMemo(() => {
    if (!selectedModel) return { requests: 0, avgLatencyMs: null as number | null, successRate: null as number | null }
    const playground = usageStats[selectedModel.id]
    let requests = playground?.totalRequests ?? 0
    let successes = playground?.successfulRequests ?? 0
    const latencies = [...(playground?.latenciesMs ?? [])]

    for (const exp of evaluations) {
      for (const sample of exp.results) {
        if (sample.model_id !== selectedModel.id) continue
        requests += 1
        if (!sample.error) successes += 1
        if (sample.latency_ms !== null) latencies.push(sample.latency_ms)
      }
    }

    const avgLatencyMs =
      latencies.length > 0
        ? latencies.reduce((sum, val) => sum + val, 0) / latencies.length
        : null
    const successRate = requests > 0 ? (successes / requests) * 100 : null

    return { requests, avgLatencyMs, successRate }
  }, [selectedModel, usageStats, evaluations])

  const filterOptions = useMemo(() => {
    const base = ['ollama', 'gemini', 'openai']
    const all = Array.from(new Set([...base, ...providers.map((p) => p.toLowerCase())]))
    return ['all', ...all]
  }, [providers])

  const handleSelectModel = (modelId: string) => {
    setSelectedId(modelId)
    setSearchParams({ selected: modelId }, { replace: true })
  }

  const toggleGroup = (provider: string) => {
    setCollapsed((prev) => ({ ...prev, [provider]: !prev[provider] }))
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          title="Models"
          subtitle="Explore and manage the models available in your SwitchBoard gateway."
          actions={
            <button
              type="button"
              onClick={() => void refreshModels()}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/16 bg-[#10080a]/90 px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#ef1f2d]/60 hover:text-white cursor-pointer"
            >
              <Server className="h-3.5 w-3.5 text-zinc-300" />
              <span>Local Instance</span>
            </button>
          }
        />

        {/* KPI Cards Row */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={<Box className="h-5 w-5" />}
            label="Total Models"
            value={loading ? '—' : models.length}
          />
          <StatCard
            icon={<Radio className="h-5 w-5" />}
            label="Providers"
            value={loading ? '—' : providers.length}
          />
          <StatCard
            icon={<CheckCircle2 className="h-5 w-5" />}
            iconClassName="text-[#42d674] bg-[#42d674]/12 border-[#42d674]/30"
            label="Available"
            value={loading ? '—' : models.length}
          />
          <StatCard
            icon={<Clock className="h-5 w-5" />}
            label="Last Updated"
            value={lastUpdatedAt ? formatTimestamp(lastUpdatedAt) : '—'}
            valueClassName="text-base font-medium text-white"
          />
        </section>

        {/* Main split workspace */}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
          <Card className="p-5">
            {/* Search & provider filters */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search models…"
                  aria-label="Search models"
                  className="h-10 w-full rounded-lg border border-white/14 bg-[#0b0607]/90 pl-10 pr-3.5 text-sm text-white placeholder:text-zinc-500 outline-none transition-colors focus:border-[#ef1f2d]/75"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {filterOptions.map((option) => {
                  const active = activeFilter === option
                  const label = option === 'all' ? 'All' : getProviderShortLabel(option)
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setActiveFilter(option)}
                      className={`h-8 rounded-full px-3.5 text-xs font-medium transition-all cursor-pointer ${
                        active
                          ? 'sb-btn-primary text-white'
                          : 'border border-white/14 bg-white/[0.04] text-zinc-300 hover:border-[#ef1f2d]/50 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Grouped provider list */}
            <div className="mt-5 space-y-4">
              {loading ? (
                <div className="flex h-44 items-center justify-center">
                  <LoadingSpinner label="Fetching models from /v1/models…" />
                </div>
              ) : error ? (
                <EmptyState
                  icon={<Server className="h-5 w-5" />}
                  title="Could not load models"
                  description={error}
                  action={
                    <Button variant="outlineCrimson" size="sm" onClick={() => void refreshModels()}>
                      Retry
                    </Button>
                  }
                />
              ) : groupedFiltered.length === 0 ? (
                <EmptyState
                  icon={<Search className="h-5 w-5" />}
                  title="No matching models"
                  description="Try clearing your search query or switching the provider filter."
                />
              ) : (
                groupedFiltered.map(([provider, groupModels]) => {
                  const isCollapsed = Boolean(collapsed[provider])
                  return (
                    <div
                      key={provider}
                      className="overflow-hidden rounded-xl border border-white/12 bg-black/30"
                    >
                      <button
                        type="button"
                        onClick={() => toggleGroup(provider)}
                        className="flex w-full items-center justify-between gap-3 border-b border-white/[0.07] bg-white/[0.02] px-4 py-3 text-left transition-colors hover:bg-white/[0.04] cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <ProviderIcon provider={provider} className="h-5 w-5" />
                          <span className="text-sm font-semibold text-white">
                            {getProviderLabel(provider)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-zinc-400">
                          <span>
                            {groupModels.length} {groupModels.length === 1 ? 'model' : 'models'}
                          </span>
                          {isCollapsed ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronUp className="h-4 w-4" />
                          )}
                        </div>
                      </button>

                      {!isCollapsed && (
                        <div className="divide-y divide-white/[0.06]">
                          {groupModels.map((model) => {
                            const meta = getModelMetadata(model.id, model.owned_by)
                            const isSelected = selectedModel?.id === model.id
                            return (
                              <div
                                key={model.id}
                                onClick={() => handleSelectModel(model.id)}
                                className={`flex flex-col gap-3 px-4 py-3.5 transition-colors cursor-pointer sm:flex-row sm:items-center sm:justify-between ${
                                  isSelected
                                    ? 'bg-[#ef1f2d]/12'
                                    : 'hover:bg-white/[0.03]'
                                }`}
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <ProviderIcon
                                    provider={model.owned_by}
                                    modelId={model.id}
                                    className="h-5 w-5"
                                  />
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="font-mono text-sm font-medium text-white">
                                        {model.id}
                                      </span>
                                      <span className="rounded-md border border-white/14 bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                                        {meta.parameterSize}
                                      </span>
                                    </div>
                                    <p className="mt-0.5 truncate text-xs text-zinc-400">
                                      {meta.description}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-3 self-end sm:self-center">
                                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#42d674]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#42d674]" />
                                    Available
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      handleSelectModel(model.id)
                                    }}
                                    className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer ${
                                      isSelected
                                        ? 'border-[#ef1f2d]/70 bg-[#ef1f2d]/20 text-white'
                                        : 'border-white/15 bg-white/[0.04] text-zinc-200 hover:border-[#ef1f2d]/50'
                                    }`}
                                  >
                                    <span>View</span>
                                    <ArrowRight className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </Card>

          {/* Right Model Detail Panel */}
          <Card className="flex flex-col justify-between p-5 h-fit xl:sticky xl:top-7">
            {selectedModel && selectedMeta ? (
              <div className="space-y-6">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/12 bg-black/40">
                    <ProviderIcon
                      provider={selectedModel.owned_by}
                      modelId={selectedModel.id}
                      className="h-7 w-7"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate font-mono text-base font-semibold text-white">
                        {selectedModel.id}
                      </h2>
                      <Badge variant="neutral">
                        {getProviderShortLabel(selectedModel.owned_by)}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                      {selectedMeta.description}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                    Model Information
                  </h3>
                  <dl className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-zinc-400">Provider</dt>
                      <dd className="font-medium text-white">
                        {getProviderLabel(selectedModel.owned_by)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-zinc-400">Parameters</dt>
                      <dd className="font-medium text-white">{selectedMeta.parameterLabel}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-zinc-400">Context Length</dt>
                      <dd className="font-medium text-white">{selectedMeta.contextLength}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-zinc-400">Capabilities</dt>
                      <dd className="flex flex-wrap justify-end gap-1.5">
                        {selectedMeta.capabilities.map((cap) => (
                          <span
                            key={cap}
                            className="rounded-md border border-white/14 bg-white/[0.05] px-2 py-0.5 text-[11px] text-zinc-200"
                          >
                            {cap}
                          </span>
                        ))}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <dt className="text-zinc-400">Status</dt>
                      <dd className="inline-flex items-center gap-1.5 text-xs font-medium text-[#42d674]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#42d674]" />
                        Registered
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="border-t border-white/[0.08] pt-5">
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-300">
                    Usage Stats (Current Instance)
                  </h3>
                  <dl className="space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <dt className="text-zinc-400">Total Requests</dt>
                      <dd className="font-mono font-medium text-white">
                        {selectedStats.requests}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-zinc-400">Avg. Latency</dt>
                      <dd className="font-mono font-medium text-white">
                        {formatLatencySeconds(selectedStats.avgLatencyMs)}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-zinc-400">Success Rate</dt>
                      <dd className="font-mono font-medium text-white">
                        {selectedStats.successRate !== null
                          ? `${selectedStats.successRate.toFixed(1)}%`
                          : '—'}
                      </dd>
                    </div>
                  </dl>
                </div>

                <Button
                  variant="outlineCrimson"
                  className="w-full"
                  onClick={() =>
                    navigate(`/playground?model=${encodeURIComponent(selectedModel.id)}`)
                  }
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Try in Playground</span>
                </Button>
              </div>
            ) : (
              <EmptyState
                icon={<Box className="h-5 w-5" />}
                title="Select a model"
                description="Choose any registered model from the list to inspect its metadata and try it in Playground."
              />
            )}
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}
