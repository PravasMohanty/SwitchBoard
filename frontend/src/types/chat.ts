export type ChatRole = 'system' | 'user' | 'assistant'

export interface ChatMessagePayload {
  role: ChatRole
  content: string
}

export interface ChatCompletionRequest {
  model: string
  messages: ChatMessagePayload[]
  temperature?: number
  max_tokens?: number | null
  stream?: boolean
}

export interface ChatCompletionResponse {
  id: string
  object: string
  created: number
  model: string
  choices: Array<{
    index: number
    message: {
      role: 'assistant'
      content: string
    }
    finish_reason: string
  }>
}

export interface ChatStreamChunk {
  id: string
  object: string
  created: number
  model: string
  choices: Array<{
    index: number
    delta: {
      role?: 'assistant'
      content?: string
    }
    finish_reason: string | null
  }>
  error?: {
    message: string
    type: string
    code: string
  }
}

export interface StoredChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
  model?: string
  latencyMs?: number
  estimatedTokens?: number
  feedback?: 'up' | 'down' | null
  error?: boolean
}

export interface ChatSession {
  id: string
  title: string
  model: string
  provider: string
  systemPrompt: string
  messages: StoredChatMessage[]
  createdAt: string
  updatedAt: string
}
