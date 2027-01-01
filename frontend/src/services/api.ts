
import axios from 'axios'
import type { ApiErrorPayload, HealthResponse } from '../types/api'
import { API_BASE_URL } from '../utils/constants'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 180_000,
})

// Log API request details during development
apiClient.interceptors.request.use((config) => {
  if (import.meta.env.DEV) {
    console.log('[API REQUEST]', {
      method: config.method?.toUpperCase(),
      url: `${config.baseURL ?? ''}${config.url ?? ''}`,
    })
  }

  return config
})

// Log API response details during development
apiClient.interceptors.response.use(
  (response) => {
    if (import.meta.env.DEV) {
      console.log('[API RESPONSE]', {
        status: response.status,
        url: response.config.url,
      })
    }

    return response
  },
  (error) => {
    if (import.meta.env.DEV) {
      console.error('[API ERROR]', {
        message: error.message,
        status: error.response?.status,
        url: error.config?.url,
        data: error.response?.data,
      })
    }

    return Promise.reject(error)
  },
)

export function parseApiError(error: unknown): string {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const data = error.response?.data

    if (data?.error?.message) return data.error.message

    if (typeof data?.detail === 'string') return data.detail

    if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
      return data.detail[0].msg
    }

    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      return 'Unable to reach the SwitchBoard gateway. Verify the backend is running on port 8000.'
    }

    if (error.response?.status) {
      return `Gateway returned HTTP ${error.response.status}.`
    }

    return error.message
  }

  if (error instanceof Error) return error.message

  return 'An unexpected error occurred.'
}

export async function fetchHealth(): Promise<HealthResponse> {
  const { data } = await apiClient.get<HealthResponse>('/health', {
    timeout: 6_000,
  })

  return data
}
