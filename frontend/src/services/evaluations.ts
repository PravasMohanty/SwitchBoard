import { apiClient } from './api'
import type {
  CreateExperimentRequest,
  ExperimentResponse,
} from '../types/evaluation'

export async function fetchEvaluations(): Promise<ExperimentResponse[]> {
  const { data } = await apiClient.get<ExperimentResponse[]>('/api/evaluations', {
    timeout: 10_000,
  })
  return Array.isArray(data) ? data : []
}

export async function fetchEvaluationById(id: string): Promise<ExperimentResponse> {
  const { data } = await apiClient.get<ExperimentResponse>(`/api/evaluations/${encodeURIComponent(id)}`)
  return data
}

export async function createEvaluation(
  payload: CreateExperimentRequest,
): Promise<ExperimentResponse> {
  const { data } = await apiClient.post<ExperimentResponse>('/api/evaluations', payload)
  return data
}

export async function runEvaluation(experimentId: string): Promise<ExperimentResponse> {
  // Evaluations call the model + local judge sequentially, so give them generous time
  const { data } = await apiClient.post<ExperimentResponse>(
    `/api/evaluations/${encodeURIComponent(experimentId)}/run`,
    undefined,
    { timeout: 300_000 },
  )
  return data
}
