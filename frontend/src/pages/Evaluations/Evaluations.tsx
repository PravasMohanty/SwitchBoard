import {
  BarChart3,
  Clock,
  FlaskConical,
  History,
  Info,
  Layers,
  Play,
  Scale,
  Server,
  Target,
  Trophy,
} from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '../../components/common/EmptyState'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { PageHeader } from '../../components/common/PageHeader'
import { StatCard } from '../../components/common/StatCard'
import { AppLayout } from '../../components/layout/AppLayout'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Input } from '../../components/ui/Input'
import { Modal } from '../../components/ui/Modal'
import { Select } from '../../components/ui/Select'
import { useEvaluations } from '../../hooks/useEvaluations'
import { useGateway } from '../../hooks/useGateway'
import { useModels } from '../../hooks/useModels'
import { parseApiError } from '../../services/api'
import type { ExperimentResponse } from '../../types/evaluation'
import { BENCHMARKS, getProviderShortLabel } from '../../utils/constants'
import {
  formatLatencySeconds,
  formatScore,
  formatTimestamp,
  inferBenchmarkNameFromExperiment,
} from '../../utils/formatters'

function statusVariant(status: ExperimentResponse['status']) {
  if (status === 'completed') return 'success'
  if (status === 'failed') return 'danger'
  if (status === 'running') return 'warning'
  return 'neutral'
}

export function Evaluations() {
  const { apiOnline } = useGateway()
  const { models } = useModels()
  const { evaluations, stats, loading, error, runQuickEvaluation } = useEvaluations()

  const [benchmarkId, setBenchmarkId] = useState(BENCHMARKS[0].id)
  const [selectedModelId, setSelectedModelId] = useState('')
  const [experimentName, setExperimentName] = useState('')
  const [systemPrompt, setSystemPrompt] = useState('')
  const [showAdvanced, setShowAdvanced] = useState(false)

  const [running, setRunning] = useState(false)
  const [runError, setRunError] = useState<string | null>(null)
  const [inspectedExperiment, setInspectedExperiment] = useState<ExperimentResponse | null>(
    null,
  )

  const effectiveModelId =
    selectedModelId && models.some((m) => m.id === selectedModelId)
      ? selectedModelId
      : (models[0]?.id ?? '')

  const selectedBenchmark =
    BENCHMARKS.find((b) => b.id === benchmarkId) ?? BENCHMARKS[0]
  const latest = stats.latestExperiment
  const latestSummary = latest?.summaries?.[0]
  const totalGen = latest?.results?.length ?? 0
  const okGen = latest?.results?.filter((r) => !r.error).length ?? 0

  const handleRun = async () => {
    if (!effectiveModelId) return
    setRunning(true)
    setRunError(null)
    try {
      await runQuickEvaluation({
        name: experimentName.trim() || `${selectedBenchmark.shortName} Benchmark`,
        benchmarkId,
        modelIds: [effectiveModelId],
        systemPrompt: systemPrompt.trim() || null,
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
          title="Evaluations"
          subtitle="Benchmark and compare model performance with automated evaluation."
        />

        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={<FlaskConical className="h-5 w-5" />}
            label="Total Runs"
            value={loading ? '—' : stats.totalRuns}
          />
          <StatCard
            icon={<Layers className="h-5 w-5" />}
            label="Benchmarks"
            value={BENCHMARKS.length}
          />
          <StatCard
            icon={<Server className="h-5 w-5" />}
            label="Models Evaluated"
            value={loading ? '—' : stats.modelsEvaluated}
          />
          <StatCard
            icon={<Trophy className="h-5 w-5" />}
            label="Best Score"
            value={stats.bestScore !== null ? formatScore(stats.bestScore) : '—'}
            badge={
              stats.bestModel ? (
                <span className="rounded-md border border-white/14 bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-zinc-200">
                  {stats.bestModel}
                </span>
              ) : undefined
            }
          />
        </section>

        {/* Middle Row: Run Evaluation + Last Evaluation Result */}
        <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Card className="p-5 xl:col-span-5">
            <div className="mb-4 flex items-center gap-2">
              <Play className="h-4 w-4 text-[#ff3845]" />
              <h2 className="text-lg font-semibold text-white">Run Evaluation</h2>
            </div>

            <div className="space-y-3.5">
              <Select
                id="eval-benchmark"
                label="Benchmark"
                value={benchmarkId}
                onChange={(e) => setBenchmarkId(e.target.value)}
                options={BENCHMARKS.map((b) => ({
                  value: b.id,
                  label: b.name,
                }))}
              />

              <Select
                id="eval-model"
                label="Model"
                value={effectiveModelId}
                onChange={(e) => setSelectedModelId(e.target.value)}
                disabled={models.length === 0}
                options={
                  models.length > 0
                    ? models.map((m) => ({
                        value: m.id,
                        label: `${m.id} (${getProviderShortLabel(m.owned_by)})`,
                      }))
                    : [{ value: '', label: 'No registered models' }]
                }
              />

              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-black/30 px-3.5 py-2.5 text-xs">
                <span className="text-zinc-400">Dataset examples</span>
                <span className="font-mono font-medium text-white">
                  {selectedBenchmark.examplesCount} prompts · LLM judge
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="text-xs font-medium text-zinc-400 transition-colors hover:text-[#ff6c76] cursor-pointer"
              >
                {showAdvanced ? '− Hide optional settings' : '+ Name & system prompt'}
              </button>

              {showAdvanced && (
                <div className="space-y-3 pt-1">
                  <Input
                    id="eval-name"
                    label="Experiment Name (optional)"
                    value={experimentName}
                    onChange={(e) => setExperimentName(e.target.value)}
                    placeholder={`${selectedBenchmark.shortName} Benchmark`}
                  />
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="eval-system-prompt"
                      className="text-xs font-medium text-zinc-300"
                    >
                      System Prompt (optional)
                    </label>
                    <textarea
                      id="eval-system-prompt"
                      rows={2}
                      value={systemPrompt}
                      onChange={(e) => setSystemPrompt(e.target.value)}
                      placeholder="Optional system instruction passed to the model…"
                      className="w-full resize-none rounded-lg border border-white/14 bg-[#0b0607]/90 p-2.5 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-[#ef1f2d]/75"
                    />
                  </div>
                </div>
              )}

              {runError && (
                <div className="rounded-lg border border-[#ef1f2d]/45 bg-[#2d0a0f]/80 px-3.5 py-2.5 text-xs text-[#ff9aa1]">
                  {runError}
                </div>
              )}

              <Button
                className="w-full"
                disabled={running || !effectiveModelId || !apiOnline}
                onClick={() => void handleRun()}
              >
                {running ? (
                  <>
                    <LoadingSpinner size="sm" />
                    <span>Evaluating…</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Run Evaluation</span>
                  </>
                )}
              </Button>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-5 xl:col-span-7">
            <div>
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#ff3845]" />
                  <h2 className="text-lg font-semibold text-white">Last Evaluation Result</h2>
                </div>
                <a
                  href="#recent-runs"
                  className="text-xs font-medium text-[#ff6c76] transition-colors hover:text-[#ff9299]"
                >
                  View All Runs →
                </a>
              </div>

              {running ? (
                <div className="flex h-44 flex-col items-center justify-center gap-3 rounded-xl border border-white/[0.08] bg-black/30">
                  <LoadingSpinner label="Running benchmark & local judge…" />
                  <p className="text-xs text-zinc-500">
                    Evaluating {effectiveModelId} on {selectedBenchmark.name}.
                  </p>
                </div>
              ) : latest ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/[0.09] bg-black/35 px-4 py-3 text-xs">
                    <span className="font-medium text-white">{latest.name}</span>
                    <span className="font-mono text-zinc-300">
                      {latest.model_ids.join(', ')}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-zinc-400">
                      <Clock className="h-3.5 w-3.5" />
                      {formatTimestamp(latest.completed_at || latest.created_at)}
                    </span>
                    <Badge variant={statusVariant(latest.status)} dot className="capitalize">
                      {latest.status}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-4 rounded-xl border border-white/[0.09] bg-black/35 p-5 sm:grid-cols-4">
                    <div>
                      <p className="text-xs text-zinc-400">Average Judge Score</p>
                      <p className="mt-2 font-mono text-3xl font-semibold text-[#ff3845]">
                        {formatScore(latestSummary?.average_judge_score)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-400">Generations</p>
                      <p className="mt-2 font-mono text-2xl font-semibold text-white">
                        {okGen} / {totalGen || latest.dataset_size}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-400">Average Latency</p>
                      <p className="mt-2 font-mono text-2xl font-semibold text-white">
                        {formatLatencySeconds(latestSummary?.average_latency_ms)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-400">Status</p>
                      <p
                        className={`mt-2 text-xl font-semibold capitalize ${
                          latest.status === 'completed'
                            ? 'text-[#42d674]'
                            : latest.status === 'failed'
                              ? 'text-[#ff6c76]'
                              : 'text-amber-300'
                        }`}
                      >
                        {latest.status}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={<FlaskConical className="h-5 w-5" />}
                  title="No evaluation runs yet"
                  description="Pick a benchmark and model on the left to generate your first judge-scored report."
                />
              )}
            </div>

            <p className="mt-4 flex items-center gap-2 border-t border-white/[0.07] pt-3.5 text-xs text-zinc-400">
              <Info className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
              <span>
                Experiments are held in memory by the backend and scored with the local{' '}
                <code className="font-mono text-zinc-300">qwen2.5:3b</code> judge.
              </span>
            </p>
          </Card>
        </section>

        {/* Bottom Row: Recent Evaluation Runs + Benchmark Details */}
        <section
          id="recent-runs"
          className="grid grid-cols-1 gap-5 xl:grid-cols-12 xl:items-stretch"
        >
          <Card className="flex flex-col p-5 xl:col-span-8">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-[#ff3845]" />
                <h2 className="text-lg font-semibold text-white">Recent Evaluation Runs</h2>
              </div>
              {evaluations.length > 0 && (
                <span className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[11px] text-zinc-400">
                  {evaluations.length} {evaluations.length === 1 ? 'run' : 'runs'}
                </span>
              )}
            </div>

            {loading ? (
              <div className="flex h-36 items-center justify-center">
                <LoadingSpinner label="Loading evaluation history…" />
              </div>
            ) : error ? (
              <EmptyState
                icon={<Server className="h-5 w-5" />}
                title="Unable to load runs"
                description={error}
              />
            ) : evaluations.length === 0 ? (
              <EmptyState
                icon={<History className="h-5 w-5" />}
                title="No history recorded"
                description="Completed and pending runs will appear here for inspection."
              />
            ) : (
              <div className="max-h-[220px] overflow-x-auto overflow-y-auto pr-1">
                <table className="w-full min-w-[540px] border-collapse text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-[#110809]/95 backdrop-blur-sm">
                    <tr className="border-b border-white/[0.08] text-xs font-medium text-zinc-400">
                      <th className="py-2.5 pr-3 font-medium">#</th>
                      <th className="py-2.5 pr-4 font-medium">Benchmark</th>
                      <th className="py-2.5 pr-4 font-medium">Model</th>
                      <th className="py-2.5 pr-4 font-medium">Score</th>
                      <th className="py-2.5 pr-4 font-medium">Latency</th>
                      <th className="py-2.5 text-right font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {evaluations.map((exp, idx) => {
                      const summary = exp.summaries?.[0]
                      return (
                        <tr
                          key={exp.id}
                          onClick={() => setInspectedExperiment(exp)}
                          className="cursor-pointer transition-colors hover:bg-white/[0.03]"
                        >
                          <td className="py-3 pr-3 font-mono text-xs text-zinc-400">
                            {evaluations.length - idx}
                          </td>
                          <td className="py-3 pr-4 font-medium text-white">
                            {inferBenchmarkNameFromExperiment(exp.name)}
                          </td>
                          <td className="py-3 pr-4 font-mono text-xs text-zinc-300">
                            {exp.model_ids.join(', ')}
                          </td>
                          <td className="py-3 pr-4 font-mono text-white">
                            {formatScore(summary?.average_judge_score)}
                          </td>
                          <td className="py-3 pr-4 font-mono text-zinc-300">
                            {formatLatencySeconds(summary?.average_latency_ms)}
                          </td>
                          <td className="py-3 text-right">
                            <Badge variant={statusVariant(exp.status)} className="capitalize">
                              {exp.status}
                            </Badge>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card className="p-5 xl:col-span-4">
            <div className="mb-4 flex items-center gap-2">
              <Info className="h-4 w-4 text-[#ff3845]" />
              <h2 className="text-lg font-semibold text-white">Benchmark Details</h2>
            </div>

            <h3 className="text-sm font-semibold text-white">{selectedBenchmark.name}</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              {selectedBenchmark.description}
            </p>

            <dl className="mt-5 space-y-3 border-t border-white/[0.08] pt-4 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-zinc-400">
                  <Layers className="h-4 w-4 text-zinc-500" />
                  Examples
                </dt>
                <dd className="font-mono text-white">{selectedBenchmark.examplesCount}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-zinc-400">
                  <Scale className="h-4 w-4 text-zinc-500" />
                  Evaluation Method
                </dt>
                <dd className="text-white">LLM Judge</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="inline-flex items-center gap-2 text-zinc-400">
                  <Target className="h-4 w-4 text-zinc-500" />
                  Metrics
                </dt>
                <dd className="text-white">{selectedBenchmark.metricLabel}</dd>
              </div>
            </dl>
          </Card>
        </section>
      </div>

      {/* Experiment details modal */}
      <Modal
        open={Boolean(inspectedExperiment)}
        title={inspectedExperiment?.name || 'Evaluation Details'}
        subtitle={
          inspectedExperiment
            ? `${inspectedExperiment.model_ids.join(', ')} · ${formatTimestamp(inspectedExperiment.created_at)}`
            : undefined
        }
        onClose={() => setInspectedExperiment(null)}
      >
        {inspectedExperiment && (
          <div className="space-y-4">
            {inspectedExperiment.results.length === 0 ? (
              <p className="text-sm text-zinc-400">
                No sample outputs recorded for this experiment yet.
              </p>
            ) : (
              inspectedExperiment.results.map((sample) => (
                <div
                  key={`${sample.model_id}-${sample.row_index}`}
                  className="rounded-xl border border-white/10 bg-black/35 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#ff737d]">
                      {sample.model_id} · Example #{sample.row_index + 1}
                    </span>
                    <div className="flex items-center gap-3 text-xs text-zinc-400">
                      <span>Score: {formatScore(sample.judge_score)}</span>
                      <span>Latency: {formatLatencySeconds(sample.latency_ms)}</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                      Prompt
                    </p>
                    <p className="mt-1 text-xs text-zinc-200">{sample.input}</p>
                  </div>
                  {sample.expected_output && (
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                        Reference Answer
                      </p>
                      <p className="mt-1 text-xs text-zinc-300">{sample.expected_output}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                      Model Output
                    </p>
                    <p className="mt-1 whitespace-pre-wrap text-xs text-white">
                      {sample.output || sample.error || '—'}
                    </p>
                  </div>
                  {sample.evaluation_error && (
                    <p className="rounded-md border border-[#ef1f2d]/40 bg-[#2d0a0f]/70 px-2.5 py-1.5 text-xs text-[#ff9aa1]">
                      Judge error: {sample.evaluation_error}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </Modal>
    </AppLayout>
  )
}
