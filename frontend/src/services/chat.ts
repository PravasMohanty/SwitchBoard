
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
  console.log('[STREAM] Starting request', {
    url: `${API_BASE_URL}/v1/chat/completions`,
    model: payload.model,
    messages: payload.messages,
    signalAborted: handlers.signal?.aborted,
  })

  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}/v1/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({ ...payload, stream: true }),
      signal: handlers.signal,
    })
  } catch (error) {
    console.error('[STREAM] Fetch failed', error)
    throw error
  }

  console.log('[STREAM] Response received', {
    status: response.status,
    ok: response.ok,
    contentType: response.headers.get('content-type'),
  })

  if (!response.ok) {
    let errorMessage = `Gateway returned HTTP ${response.status}.`
    try {
      const json = await response.json()
      console.error('[STREAM] HTTP error body', json)

      if (json?.error?.message) errorMessage = json.error.message
      else if (typeof json?.detail === 'string') errorMessage = json.detail
    } catch {
      // Keep fallback status message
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
  let eventCount = 0

  const processEvent = (rawEvent: string) => {
    console.log('[STREAM] Raw event received:', rawEvent)

    for (const line of rawEvent.split(/\r?\n/)) {
      if (!line.startsWith('data:')) continue

      const dataStr = line.slice(5).trim()
      if (!dataStr) continue

      if (dataStr === '[DONE]') {
        console.log('[STREAM] Received DONE marker')
        continue
      }

      let parsed: ChatStreamChunk

      try {
        parsed = JSON.parse(dataStr) as ChatStreamChunk
      } catch (error) {
        console.error('[STREAM] Failed to parse event', dataStr, error)
        throw error
      }

      if (parsed.error?.message) {
        console.error('[STREAM] Backend sent an error event', parsed.error)
        throw new Error(parsed.error.message)
      }

      const delta = parsed.choices?.[0]?.delta?.content

      if (delta) {
        eventCount++
        fullText += delta
        console.log('[STREAM] Token received', {
          token: delta,
          eventCount,
        })
        handlers.onToken(delta)
      }
    }
  }

  try {
    while (true) {
      const { value, done } = await reader.read()

      if (done) {
        console.log('[STREAM] Reader closed', {
          eventCount,
          receivedText: fullText,
          remainingBuffer: buffer,
        })

        buffer += decoder.decode()

        if (buffer.trim()) processEvent(buffer)
        break
      }

      const decoded = decoder.decode(value, { stream: true })

      console.log('[STREAM] Network chunk received', {
        bytes: value?.length,
        decoded,
      })

      buffer += decoded

      const events = buffer.split(/\r?\n\r?\n/)
      buffer = events.pop() ?? ''

      for (const event of events) {
        if (event.trim()) processEvent(event)
      }
    }
  } catch (error) {
    console.error('[STREAM] Stream processing failed', error)
    throw error
  } finally {
    reader.releaseLock()
  }

  console.log('[STREAM] Completed successfully', {
    eventCount,
    totalCharacters: fullText.length,
  })

  return fullText
}

export { parseApiError }
