import {
  CheckCircle2,
  Code2,
  FlaskConical,
  Info,
  Layers,
  Monitor,
  Play,
  RefreshCw,
  Server,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { EmptyState } from '../../components/common/EmptyState'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { PageHeader } from '../../components/common/PageHeader'
import { StatCard } from '../../components/common/StatCard'
import { AppLayout } from '../../components/layout/AppLayout'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { ProviderIcon } from '../../components/ui/ProviderIcon'
import { Select } from '../../components/ui/Select'
import { useEvaluations } from '../../hooks/useEvaluations'
import { useGateway } from '../../hooks/useGateway'
import { useModels } from '../../hooks/useModels'
import { parseApiError } from '../../services/api'
import { BENCHMARKS, GATEWAY_ENDPOINTS, getProviderShortLabel } from '../../utils/constants'
import { formatLatencySeconds, formatScore } from '../../utils/formatters'

const OVERVIEW_ENDPOINTS = GATEWAY_ENDPOINTS.slice(0, 3)

export function Overview() {
  const navigate = useNavigate()
  const { apiOnline, healthChecking, refreshAll } = useGateway()
  const { models, providers, loading: modelsLoading, error: modelsError } = useModels()
  const { evaluations, stats, runQuickEvaluation } = useEvaluations()

  const [selectedBenchmark, setSelectedBenchmark] = useState(BENCHMARKS[0].id)
  const [selectedModel, setSelectedModel] = useState('')
  const [running, setRunning] = useState(false)
  const [runError, setRunError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const effectiveModel =
    selectedModel && models.some((m) => m.id === selectedModel)
      ? selectedModel
      : (models[0]?.id ?? '')

  const latest = stats.latestExperiment
  const latestSummary = latest?.summaries?.[0]
  const totalGenerations = latest?.results?.length ?? 0
  const successfulGenerations = latest?.results?.filter((r) => !r.error).length ?? 0

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await refreshAll()
    } finally {
      setRefreshing(false)
    }
  }

  const handleRunEval = async () => {
    if (!effectiveModel) return
    setRunning(true)
    setRunError(null)
    try {
      await runQuickEvaluation({
        benchmarkId: selectedBenchmark,
        modelIds: [effectiveModel],
      })
    } catch (err) {
      setRunError(parseApiError(err))
    } finally {
      setRunning(false)
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          title="Overview"
          subtitle="Your LLM gateway at a glance."
          actions={
            <button
              type="button"
              onClick={() => void handleRefresh()}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/16 bg-[#10080a]/90 px-3.5 text-xs font-medium tracking-wider text-zinc-200 transition-colors hover:border-[#ef1f2d]/60 hover:text-white cursor-pointer"
              title="Refresh gateway data"
            >
              <Monitor className="h-3.5 w-3.5 text-zinc-300" />
              <span>LOCAL INSTANCE</span>
              <RefreshCw
                className={`h-3 w-3 text-zinc-400 ${refreshing ? 'animate-spin text-[#ff4d58]' : ''}`}
              />
            </button>
          }
        />

        {/* KPI Cards Row */}
        <section
          aria-label="Gateway Metrics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <StatCard
            icon={<Layers className="h-5 w-5" />}
            label="Registered Models"
            value={modelsLoading ? '—' : models.length}
          />
          <StatCard
            icon={<Code2 className="h-5 w-5" />}
            label="Providers Configured"
            value={modelsLoading ? '—' : providers.length}
          />
          <StatCard
            icon={<FlaskConical className="h-5 w-5" />}
            label="Evaluation Runs"
            value={evaluations.length}
            badge={
              <span className="rounded-full border border-white/14 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                in-memory
              </span>
            }
          />
          <StatCard
            icon={<Server className="h-5 w-5" />}
            label="API Status"
            value={healthChecking ? 'Checking' : apiOnline ? 'Online' : 'Offline'}
            valueClassName={
              healthChecking
                ? 'text-amber-300'
                : apiOnline
                  ? 'text-[#42d674]'
                  : 'text-[#ff5964]'
            }
          />
        </section>

        {/* Middle Row: Available Models + Evaluation Workspace */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Card className="flex flex-col justify-between p-5 xl:col-span-6">
            <div>
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-white">Available Models</h2>
                <Link
                  to="/models"
                  className="text-xs font-medium text-zinc-400 transition-colors hover:text-[#ff6c76]"
                >
                  Manage all →
                </Link>
              </div>

              {modelsLoading ? (
                <div className="flex h-36 items-center justify-center">
                  <LoadingSpinner label="Loading registered models…" />
                </div>
              ) : modelsError ? (
                <EmptyState
                  icon={<Server className="h-5 w-5" />}
                  title="Gateway unreachable"
                  description={modelsError}
                  action={
                    <Button variant="outlineCrimson" size="sm" onClick={() => void handleRefresh()}>
                      Retry connection
                    </Button>
                  }
                />
              ) : models.length === 0 ? (
                <EmptyState
                  icon={<Layers className="h-5 w-5" />}
                  title="No models registered"
                  description="Check your provider configuration in the SwitchBoard backend."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[380px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                        <th className="pb-2.5 pr-4 font-medium">Model</th>
                        <th className="pb-2.5 pr-4 font-medium">Provider</th>
                        <th className="pb-2.5 text-right font-medium">Availability</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {models.map((model) => (
                        <tr
                          key={model.id}
                          onClick={() => navigate(`/models?selected=${encodeURIComponent(model.id)}`)}
                          className="group cursor-pointer transition-colors hover:bg-white/[0.03]"
                        >
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-3">
                              <ProviderIcon
                                provider={model.owned_by}
                                modelId={model.id}
                                className="h-5 w-5"
                              />
                              <span className="font-mono text-sm text-zinc-100 group-hover:text-white">
                                {model.id}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-sm text-zinc-300">
                            {getProviderShortLabel(model.owned_by)}
                          </td>
                          <td className="py-3 text-right">
                            <Badge variant="success">Registered</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <p className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3.5 text-xs text-zinc-400">
              <Info className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              <span>Availability reflects registration, not a live provider health check.</span>
            </p>
          </Card>

          <Card className="flex flex-col justify-between p-5 xl:col-span-6">
            <div>
              <h2 className="mb-4 text-lg font-semibold text-white">Evaluation Workspace</h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <Select
                  id="overview-benchmark"
                  label="Benchmark"
                  value={selectedBenchmark}
                  onChange={(e) => setSelectedBenchmark(e.target.value)}
                  options={BENCHMARKS.map((b) => ({
                    value: b.id,
                    label: `${b.shortName} Benchmark`,
                  }))}
                />

                <Select
                  id="overview-model"
                  label="Model"
                  value={effectiveModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  disabled={models.length === 0}
                  options={
                    models.length > 0
                      ? models.map((m) => ({ value: m.id, label: m.id }))
                      : [{ value: '', label: 'No models available' }]
                  }
                />

                <Button
                  onClick={() => void handleRunEval()}
                  disabled={running || !effectiveModel || !apiOnline}
                  className="h-10 px-4"
                >
                  {running ? (
                    <>
                      <LoadingSpinner size="sm" />
                      <span>Running…</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Run Evaluation</span>
                    </>
                  )}
                </Button>
              </div>

              {runError && (
                <div className="mt-3 rounded-lg border border-[#ef1f2d]/45 bg-[#2d0a0f]/80 px-3.5 py-2.5 text-xs text-[#ff9aa1]">
                  {runError}
                </div>
              )}

              <div className="mt-4 rounded-xl border border-white/[0.08] bg-black/35 px-4 py-4">
                {running ? (
                  <div className="flex items-center justify-between gap-4 py-1">
                    <div className="flex items-center gap-3">
                      <LoadingSpinner size="sm" />
                      <div>
                        <p className="text-sm font-medium text-white">Running benchmark…</p>
                        <p className="text-xs text-zinc-400">
                          Evaluating {effectiveModel} with local LLM judge.
                        </p>
                      </div>
                    </div>
                  </div>
                ) : latest ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:divide-x sm:divide-white/[0.08]">
                    <div className="flex items-start gap-2.5">
                      {latest.status === 'failed' ? (
                        <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#ff4d58]" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#42d674]" />
                      )}
                      <div>
                        <p
                          className={`text-sm font-semibold capitalize ${
                            latest.status === 'failed' ? 'text-[#ff6c76]' : 'text-[#42d674]'
                          }`}
                        >
                          {latest.status}
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-400">
                          {successfulGenerations} / {totalGenerations || latest.dataset_size}{' '}
                          generations
                        </p>
                      </div>
                    </div>

                    <div className="sm:pl-4">
                      <p className="text-xs text-zinc-400">Average judge score</p>
                      <p className="mt-1 font-mono text-2xl font-semibold text-white">
                        {formatScore(latestSummary?.average_judge_score)}
                      </p>
                    </div>

                    <div className="sm:pl-4">
                      <p className="text-xs text-zinc-400">Average latency</p>
                      <p className="mt-1 font-mono text-2xl font-semibold text-white">
                        {formatLatencySeconds(latestSummary?.average_latency_ms)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 py-1">
                    <div>
                      <p className="text-sm font-medium text-zinc-200">No evaluations run yet</p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        Select a benchmark and registered model above to run your first evaluation.
                      </p>
                    </div>
                    <Link
                      to="/evaluations"
                      className="shrink-0 text-xs font-medium text-[#ff6c76] hover:underline"
                    >
                      Open suite →
                    </Link>
                  </div>
                )}
              </div>
            </div>

            <p className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3.5 text-xs text-zinc-400">
              <Info className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              <span>Results currently held in memory.</span>
            </p>
          </Card>
        </section>

        {/* Bottom Row: Gateway Endpoints + Getting Started */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Card className="p-5 xl:col-span-7">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-white">Gateway Endpoints</h2>
              <Link
                to="/docs"
                className="text-xs font-medium text-zinc-400 transition-colors hover:text-[#ff6c76]"
              >
                Full docs →
              </Link>
            </div>

            <div className="divide-y divide-white/[0.07]">
              {OVERVIEW_ENDPOINTS.map((ep) => (
                <div
                  key={`${ep.method}-${ep.path}`}
                  className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <Badge
                      variant={ep.method === 'GET' ? 'methodGet' : 'methodPost'}
                      className="w-14 justify-center"
                    >
                      {ep.method}
                    </Badge>
                    <code className="truncate font-mono text-sm text-white">{ep.path}</code>
                  </div>
                  <span className="text-xs text-zinc-400 sm:text-right">{ep.summary}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 xl:col-span-5">
            <h2 className="mb-4 text-lg font-semibold text-white">Getting Started</h2>

            <ol className="relative space-y-4">
              <div
                className="absolute bottom-4 left-[13px] top-4 w-[1px] bg-gradient-to-b from-[#ef1f2d]/60 via-[#ef1f2d]/30 to-transparent"
                aria-hidden="true"
              />
              {[
                {
                  step: '1',
                  title: 'Browse registered models',
                  desc: 'See the models and providers configured in SwitchBoard.',
                  to: '/models',
                },
                {
                  step: '2',
                  title: 'Test a prompt in Playground',
                  desc: 'Interact with any registered model via a chat interface.',
                  to: '/playground',
                },
                {
                  step: '3',
                  title: 'Run a benchmark in Evaluations',
                  desc: 'Evaluate a model on a task using a simple judge-based setup.',
                  to: '/evaluations',
                },
              ].map((item) => (
                <li key={item.step} className="relative">
                  <Link
                    to={item.to}
                    className="group flex items-start gap-3.5 rounded-lg p-1 -m-1 transition-colors hover:bg-white/[0.03]"
                  >
                    <span className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#ef1f2d]/60 bg-[#3a0b11] text-xs font-semibold text-white shadow-[0_0_12px_rgba(239,31,45,0.28)]">
                      {item.step}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-white group-hover:text-[#ffdadf]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">{item.desc}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </Card>
        </section>
      </div>
    </AppLayout>
  )
}
