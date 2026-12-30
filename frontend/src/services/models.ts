import { apiClient } from './api'
import type { GatewayModel, ModelsListResponse } from '../types/model'

export async function fetchModels(): Promise<GatewayModel[]> {
  const { data } = await apiClient.get<ModelsListResponse>('/v1/models', {
    timeout: 10_000,
  })
  return Array.isArray(data?.data) ? data.data : []
}
