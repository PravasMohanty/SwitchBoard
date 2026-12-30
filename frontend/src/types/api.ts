export interface HealthResponse {
  status: string
  message: string
}

export interface ApiErrorPayload {
  error?: {
    message?: string
    type?: string
    code?: string
  }
  detail?: string | Array<{ msg?: string }>
}

export interface GatewayEndpointDoc {
  method: 'GET' | 'POST'
  path: string
  summary: string
  description: string
  tag: 'Health' | 'Models' | 'Chat' | 'Evaluations'
}
