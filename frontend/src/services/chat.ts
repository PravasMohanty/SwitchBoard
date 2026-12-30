import { apiClient, parseApiError } from './api'
import { API_BASE_URL } from '../utils/constants'
import type {
  ChatCompletionRequest,
  ChatCompletionResponse,
  ChatStreamChunk,
} from '../types/chat'

export async function sendChatCompletion(
  payload: ChatCompletionRequest,
  signal?: AbortSignal,
): Promise<ChatCompletionResponse> {
  const { data } = await apiClient.post<ChatCompletionResponse>(
    '/v1/chat/completions',
    { ...payload, stream: false },
    { signal },
  )
  return data
}

export interface StreamHandlers {
  onToken: (chunk: string) => void
  onError?: (message: string) => void
  signal?: AbortSignal
}

export async function streamChatCompletion(
  payload: ChatCompletionRequest,
  handlers: StreamHandlers,
): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/v1/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({ ...payload, stream: true }),
    signal: handlers.signal,
  })

  if (!response.ok) {
    let errorMessage = `Gateway returned HTTP ${response.status}.`
    try {
      const json = (await response.json()) as {
        error?: { message?: string }
        detail?: string
      }
      if (json?.error?.message) errorMessage = json.error.message
      else if (typeof json?.detail === 'string') errorMessage = json.detail
    } catch {
      // Fallback to status message if body isn't JSON
    }
    throw new Error(errorMessage)
  }

  if (!response.body) {
    throw new Error('Streaming response body is unavailable in this browser.')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let fullText = ''

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const events = buffer.split(/\r?\n\r?\n/)
      buffer = events.pop() ?? ''

      for (const rawEvent of events) {
        const lines = rawEvent.split(/\r?\n/)
        for (const line of lines) {
          if (!line.startsWith('data:')) continue
          const dataStr = line.slice(5).trim()
          if (!dataStr || dataStr === '[DONE]') continue

          try {
            const parsed = JSON.parse(dataStr) as ChatStreamChunk
            if (parsed.error?.message) {
              handlers.onError?.(parsed.error.message)
              throw new Error(parsed.error.message)
            }
            const delta = parsed.choices?.[0]?.delta?.content
            if (delta) {
              fullText += delta
              handlers.onToken(delta)
            }
          } catch (err) {
            if (err instanceof SyntaxError) {
              continue
            }
            throw err
          }
        }
      }
    }
  } finally {
    reader.releaseLock()
  }

  return fullText
}

export { parseApiError }
