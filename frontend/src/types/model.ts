export type ProviderId = 'ollama' | 'gemini' | 'openai' | string

export interface GatewayModel {
  id: string
  object: string
  owned_by: ProviderId
}

export interface ModelsListResponse {
  object: string
  data: GatewayModel[]
}

export interface ModelMetadata {
  providerLabel: string
  description: string
  parameterSize: string
  parameterLabel: string
  contextLength: string
  capabilities: string[]
  runtimeNote: string
}

export interface ModelUsageStat {
  totalRequests: number
  latenciesMs: number[]
  successfulRequests: number
}
