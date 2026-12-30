import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { fetchHealth, parseApiError } from '../services/api'
import {
  createEvaluation,
  fetchEvaluations,
  runEvaluation,
} from '../services/evaluations'
import { fetchModels } from '../services/models'
import type { ExperimentResponse } from '../types/evaluation'
import type { GatewayModel, ModelUsageStat } from '../types/model'
import { BENCHMARKS, STORAGE_KEYS } from '../utils/constants'
import { GatewayContext } from './gateway-context'

function loadUsageStats(): Record<string, ModelUsageStat> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.modelUsage)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as Record<string, ModelUsageStat>
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function GatewayProvider({ children }: { children: ReactNode }) {
  const [apiOnline, setApiOnline] = useState(false)
  const [healthChecking, setHealthChecking] = useState(true)
  const [healthMessage, setHealthMessage] = useState('Checking gateway status…')

  const [models, setModels] = useState<GatewayModel[]>([])
  const [modelsLoading, setModelsLoading] = useState(true)
  const [modelsError, setModelsError] = useState<string | null>(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null)

  const [evaluations, setEvaluations] = useState<ExperimentResponse[]>([])
  const [evaluationsLoading, setEvaluationsLoading] = useState(true)
  const [evaluationsError, setEvaluationsError] = useState<string | null>(null)

  const [usageStats, setUsageStats] = useState<Record<string, ModelUsageStat>>(loadUsageStats)

  const refreshHealth = useCallback(async () => {
    setHealthChecking(true)
    try {
      const res = await fetchHealth()
      const healthy = res.status?.toLowerCase() === 'healthy'
      setApiOnline(healthy)
      setHealthMessage(res.message || 'SwitchBoard is running.')
      return healthy
    } catch (err) {
      setApiOnline(false)
      setHealthMessage(parseApiError(err))
      return false
    } finally {
      setHealthChecking(false)
    }
  }, [])

  const refreshModels = useCallback(async () => {
    setModelsLoading(true)
    try {
      const data = await fetchModels()
      setModels(data)
      setModelsError(null)
      setLastUpdatedAt(new Date().toISOString())
      return data
    } catch (err) {
      setModelsError(parseApiError(err))
      return []
    } finally {
      setModelsLoading(false)
    }
  }, [])

  const refreshEvaluations = useCallback(async () => {
    setEvaluationsLoading(true)
    try {
      const data = await fetchEvaluations()
      const sorted = [...data].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
      setEvaluations(sorted)
      setEvaluationsError(null)
      return sorted
    } catch (err) {
      setEvaluationsError(parseApiError(err))
      return []
    } finally {
      setEvaluationsLoading(false)
    }
  }, [])

  const refreshAll = useCallback(async () => {
    await Promise.all([refreshHealth(), refreshModels(), refreshEvaluations()])
  }, [refreshHealth, refreshModels, refreshEvaluations])

  const recordModelUsage = useCallback(
    (modelId: string, latencyMs: number, success: boolean) => {
      setUsageStats((prev) => {
        const existing = prev[modelId] ?? {
          totalRequests: 0,
          latenciesMs: [],
          successfulRequests: 0,
        }
        const next: Record<string, ModelUsageStat> = {
          ...prev,
          [modelId]: {
            totalRequests: existing.totalRequests + 1,
            successfulRequests: existing.successfulRequests + (success ? 1 : 0),
            latenciesMs: [...existing.latenciesMs.slice(-49), latencyMs],
          },
        }
        try {
          localStorage.setItem(STORAGE_KEYS.modelUsage, JSON.stringify(next))
        } catch {
          // Ignore storage quota errors
        }
        return next
      })
    },
    [],
  )

  const runQuickEvaluation = useCallback(
    async ({
      name,
      benchmarkId,
      modelIds,
      systemPrompt,
    }: {
      name?: string
      benchmarkId: string
      modelIds: string[]
      systemPrompt?: string | null
    }) => {
      const benchmark = BENCHMARKS.find((b) => b.id === benchmarkId)
      const experimentName =
        name?.trim() || `${benchmark?.shortName ?? benchmarkId} Benchmark`

      const created = await createEvaluation({
        name: experimentName,
        benchmark_id: benchmarkId,
        model_ids: modelIds,
        system_prompt: systemPrompt?.trim() || null,
      })

      setEvaluations((prev) => [created, ...prev])

      try {
        const completed = await runEvaluation(created.id)
        setEvaluations((prev) =>
          prev.map((exp) => (exp.id === completed.id ? completed : exp)),
        )
        return completed
      } catch (err) {
        await refreshEvaluations()
        throw err
      }
    },
    [refreshEvaluations],
  )

  useEffect(() => {
    let active = true

    void Promise.allSettled([fetchHealth(), fetchModels(), fetchEvaluations()]).then(
      ([healthRes, modelsRes, evalsRes]) => {
        if (!active) return

        if (healthRes.status === 'fulfilled') {
          const healthy = healthRes.value.status?.toLowerCase() === 'healthy'
          setApiOnline(healthy)
          setHealthMessage(healthRes.value.message || 'SwitchBoard is running.')
        } else {
          setApiOnline(false)
          setHealthMessage(parseApiError(healthRes.reason))
        }
        setHealthChecking(false)

        if (modelsRes.status === 'fulfilled') {
          setModels(modelsRes.value)
          setModelsError(null)
          setLastUpdatedAt(new Date().toISOString())
        } else {
          setModelsError(parseApiError(modelsRes.reason))
        }
        setModelsLoading(false)

        if (evalsRes.status === 'fulfilled') {
          const sorted = [...evalsRes.value].sort(
            (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
          )
          setEvaluations(sorted)
          setEvaluationsError(null)
        } else {
          setEvaluationsError(parseApiError(evalsRes.reason))
        }
        setEvaluationsLoading(false)
      },
    )

    const timer = window.setInterval(() => {
      void refreshHealth()
    }, 20_000)

    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [refreshHealth])

  return (
    <GatewayContext.Provider
      value={{
        apiOnline,
        healthChecking,
        healthMessage,
        models,
        modelsLoading,
        modelsError,
        lastUpdatedAt,
        evaluations,
        evaluationsLoading,
        evaluationsError,
        usageStats,
        refreshHealth,
        refreshModels,
        refreshEvaluations,
        refreshAll,
        runQuickEvaluation,
        recordModelUsage,
      }}
    >
      {children}
    </GatewayContext.Provider>
  )
}
