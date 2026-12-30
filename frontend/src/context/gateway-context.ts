import { createContext } from 'react'
import type { ExperimentResponse } from '../types/evaluation'
import type { GatewayModel, ModelUsageStat } from '../types/model'

export interface GatewayContextValue {
  apiOnline: boolean
  healthChecking: boolean
  healthMessage: string
  models: GatewayModel[]
  modelsLoading: boolean
  modelsError: string | null
  lastUpdatedAt: string | null
  evaluations: ExperimentResponse[]
  evaluationsLoading: boolean
  evaluationsError: string | null
  usageStats: Record<string, ModelUsageStat>
  refreshHealth: () => Promise<boolean>
  refreshModels: () => Promise<GatewayModel[]>
  refreshEvaluations: () => Promise<ExperimentResponse[]>
  refreshAll: () => Promise<void>
  runQuickEvaluation: (params: {
    name?: string
    benchmarkId: string
    modelIds: string[]
    systemPrompt?: string | null
  }) => Promise<ExperimentResponse>
  recordModelUsage: (modelId: string, latencyMs: number, success: boolean) => void
}

export const GatewayContext = createContext<GatewayContextValue | null>(null)
