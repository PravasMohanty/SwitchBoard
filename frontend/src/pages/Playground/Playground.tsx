import {
  Check,
  Copy,
  Download,
  Info,
  Layers,
  MessageSquareText,
  Plus,
  Send,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User,
  Zap,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AppLayout } from '../../components/layout/AppLayout'
import { Card } from '../../components/ui/Card'
import { ProviderIcon } from '../../components/ui/ProviderIcon'
import { Select } from '../../components/ui/Select'
import { Tooltip } from '../../components/ui/Tooltip'
import { useGateway } from '../../hooks/useGateway'
import { useModels } from '../../hooks/useModels'
import {
  parseApiError,
  sendChatCompletion,
  streamChatCompletion,
} from '../../services/chat'
import type { ChatMessagePayload, ChatSession, StoredChatMessage } from '../../types/chat'
import {
  STORAGE_KEYS,
  getModelMetadata,
  getProviderShortLabel,
} from '../../utils/constants'
import {
  estimateTokens,
  formatLatencySeconds,
  formatRelativeTime,
  generateId,
  startTimer,
} from '../../utils/formatters'

const STARTER_PROMPTS = [
  'Explain RAG in simple terms.',
  'Compare supervised vs unsupervised machine learning.',
  'Write a Python function to check if a string is a palindrome.',
]

function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.chatSessions)
    if (!raw) return []
    const parsed = JSON.parse(raw) as ChatSession[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function saveSessions(sessions: ChatSession[]) {
  try {
    localStorage.setItem(STORAGE_KEYS.chatSessions, JSON.stringify(sessions.slice(0, 30)))
  } catch {
    // Ignore storage quota errors
  }
}

function createEmptySession(modelId: string, provider: string): ChatSession {
  const now = new Date().toISOString()
  return {
    id: generateId(),
    title: 'New Chat',
    model: modelId,
    provider,
    systemPrompt: '',
    messages: [],
    createdAt: now,
    updatedAt: now,
  }
}

/** Lightweight safe formatter for inline bold/code and code blocks inside messages */
function MessageContent({ content }: { content: string }) {
  const segments = content.split(/(```[\s\S]*?```)/g)

  return (
    <div className="space-y-2.5 text-[14px] leading-relaxed text-zinc-100 break-words">
      {segments.map((segment, segIdx) => {
        if (segment.startsWith('```') && segment.endsWith('```')) {
          const inner = segment.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '')
          return (
            <pre
              key={segIdx}
              className="overflow-x-auto rounded-lg border border-white/10 bg-[#050304] p-3 font-mono text-xs text-zinc-200"
            >
              <code>{inner}</code>
            </pre>
          )
        }

        const lines = segment.split('\n')
        return lines.map((line, lineIdx) => {
          if (!line.trim()) return <div key={`${segIdx}-${lineIdx}`} className="h-1" />
          const parts = line.split(/(\*\*.*?\*\*|`[^`]+`)/g)
          return (
            <p key={`${segIdx}-${lineIdx}`} className="whitespace-pre-wrap">
              {parts.map((part, pIdx) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                  return (
                    <strong key={pIdx} className="font-semibold text-white">
                      {part.slice(2, -2)}
                    </strong>
                  )
                }
                if (part.startsWith('`') && part.endsWith('`')) {
                  return (
                    <code
                      key={pIdx}
                      className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[12px] text-[#ff9aa1]"
                    >
                      {part.slice(1, -1)}
                    </code>
                  )
                }
                return <span key={pIdx}>{part}</span>
              })}
            </p>
          )
        })
      })}
    </div>
  )
}

export function Playground() {
  const [searchParams] = useSearchParams()
  const { apiOnline, recordModelUsage } = useGateway()
  const { models, providers } = useModels()

  const [sessions, setSessions] = useState<ChatSession[]>(loadSessions)
  const [activeSessionId, setActiveSessionId] = useState<string>(() => loadSessions()[0]?.id ?? '')

  const [selectedProvider, setSelectedProvider] = useState<string>('')
  const [selectedModel, setSelectedModel] = useState<string>('')
  const [temperature, setTemperature] = useState(0.7)
  const [maxTokens, setMaxTokens] = useState(1024)
  const [streaming, setStreaming] = useState(true)
  const [systemPrompt, setSystemPrompt] = useState('')
  const [showSystemPrompt, setShowSystemPrompt] = useState(false)

  const [input, setInput] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null)
  const [lastTokensEst, setLastTokensEst] = useState<number | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [chatCopied, setChatCopied] = useState(false)

  const abortRef = useRef<AbortController | null>(null)
  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  // Derive active model & provider cleanly without effect-driven state syncing
  const queryModel = searchParams.get('model')
  const matchedQueryModel = queryModel ? models.find((m) => m.id === queryModel) : undefined
  const activeModelObj =
    (selectedModel && models.find((m) => m.id === selectedModel)) ||
    matchedQueryModel ||
    models[0] ||
    null

  const effectiveModel = activeModelObj?.id ?? selectedModel
  const effectiveProvider = activeModelObj?.owned_by ?? selectedProvider

  useEffect(() => {
    saveSessions(sessions)
  }, [sessions])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [sessions, activeSessionId, isGenerating])

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId],
  )

  const providerModels = useMemo(() => {
    if (!effectiveProvider) return models
    return models.filter((m) => m.owned_by === effectiveProvider)
  }, [models, effectiveProvider])

  const activeMeta = effectiveModel
    ? getModelMetadata(effectiveModel, effectiveProvider || 'ollama')
    : null

  const updateSession = (
    sessionId: string,
    updater: (session: ChatSession) => ChatSession,
  ) => {
    setSessions((prev) =>
      prev.map((session) => (session.id === sessionId ? updater(session) : session)),
    )
  }

  const handleNewChat = () => {
    if (isGenerating) {
      abortRef.current?.abort()
    }
    const modelId = selectedModel || models[0]?.id || 'qwen2.5:3b'
    const provider = selectedProvider || models[0]?.owned_by || 'ollama'
    const session = createEmptySession(modelId, provider)
    setSessions((prev) => [session, ...prev])
    setActiveSessionId(session.id)
    setLastLatencyMs(null)
    setLastTokensEst(null)
  }

  const handleSelectSession = (session: ChatSession) => {
    if (isGenerating) return
    setActiveSessionId(session.id)
    if (models.some((m) => m.id === session.model)) {
      setSelectedModel(session.model)
      setSelectedProvider(session.provider)
    }
    setSystemPrompt(session.systemPrompt || '')
  }

  const handleDeleteSession = (sessionId: string) => {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== sessionId)
      if (activeSessionId === sessionId) {
        setActiveSessionId(remaining[0]?.id ?? '')
      }
      return remaining
    })
  }

  const handleProviderChange = (provider: string) => {
    setSelectedProvider(provider)
    const first = models.find((m) => m.owned_by === provider)
    if (first) {
      setSelectedModel(first.id)
    }
  }

  const handleStop = () => {
    abortRef.current?.abort()
  }

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(id)
      window.setTimeout(() => setCopiedId(null), 1500)
    } catch {
      // Clipboard unavailable
    }
  }

  const handleCopyConversation = async () => {
    if (!activeSession || activeSession.messages.length === 0) return
    const transcript = activeSession.messages
      .map((m) => `${m.role === 'user' ? 'User' : m.model || 'Assistant'}:\n${m.content}`)
      .join('\n\n---\n\n')
    try {
      await navigator.clipboard.writeText(transcript)
      setChatCopied(true)
      window.setTimeout(() => setChatCopied(false), 1500)
    } catch {
      // Clipboard unavailable
    }
  }

  const handleExportConversation = () => {
    if (!activeSession) return
    const blob = new Blob([JSON.stringify(activeSession, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `switchboard-chat-${activeSession.id.slice(0, 8)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleFeedback = (messageId: string, feedback: 'up' | 'down') => {
    if (!activeSession) return
    updateSession(activeSession.id, (s) => ({
      ...s,
      messages: s.messages.map((m) =>
        m.id === messageId
          ? { ...m, feedback: m.feedback === feedback ? null : feedback }
          : m,
      ),
    }))
  }

  const sendMessage = async (promptText?: string) => {
    const content = (promptText ?? input).trim()
    if (!content || isGenerating || !effectiveModel) return

    setInput('')

    let currentSession = activeSession
    if (!currentSession) {
      currentSession = createEmptySession(effectiveModel, effectiveProvider || 'ollama')
      setSessions((prev) => [currentSession!, ...prev])
      setActiveSessionId(currentSession.id)
    }

    const sessionId = currentSession.id
    const now = new Date().toISOString()
    const userMessage: StoredChatMessage = {
      id: generateId(),
      role: 'user',
      content,
      createdAt: now,
    }
    const assistantId = generateId()
    const assistantPlaceholder: StoredChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      createdAt: now,
      model: effectiveModel,
    }

    const historyPayload: ChatMessagePayload[] = []
    if (systemPrompt.trim()) {
      historyPayload.push({ role: 'system', content: systemPrompt.trim() })
    }
    for (const msg of currentSession.messages) {
      if (!msg.error) {
        historyPayload.push({ role: msg.role, content: msg.content })
      }
    }
    historyPayload.push({ role: 'user', content })

    const updatedTitle =
      currentSession.messages.length === 0
        ? content.slice(0, 38) + (content.length > 38 ? '…' : '')
        : currentSession.title

    updateSession(sessionId, (s) => ({
      ...s,
      title: updatedTitle,
      model: effectiveModel,
      provider: effectiveProvider,
      systemPrompt,
      updatedAt: now,
      messages: [...s.messages, userMessage, assistantPlaceholder],
    }))

    const controller = new AbortController()
    abortRef.current = controller
    setIsGenerating(true)
    const elapsed = startTimer()

    try {
      let fullReply = ''

      if (streaming) {
        fullReply = await streamChatCompletion(
          {
            model: effectiveModel,
            messages: historyPayload,
            temperature,
            max_tokens: maxTokens,
            stream: true,
          },
          {
            signal: controller.signal,
            onToken: (token) => {
              updateSession(sessionId, (s) => ({
                ...s,
                messages: s.messages.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + token } : m,
                ),
              }))
            },
          },
        )
      } else {
        const res = await sendChatCompletion(
          {
            model: effectiveModel,
            messages: historyPayload,
            temperature,
            max_tokens: maxTokens,
            stream: false,
          },
          controller.signal,
        )
        fullReply = res.choices?.[0]?.message?.content ?? ''
        updateSession(sessionId, (s) => ({
          ...s,
          messages: s.messages.map((m) =>
            m.id === assistantId ? { ...m, content: fullReply } : m,
          ),
        }))
      }

      const elapsedMs = elapsed()
      const estTokens =
        estimateTokens(fullReply) +
        historyPayload.reduce((acc, m) => acc + estimateTokens(m.content), 0)

      setLastLatencyMs(elapsedMs)
      setLastTokensEst(estTokens)
      recordModelUsage(effectiveModel, elapsedMs, true)

      updateSession(sessionId, (s) => ({
        ...s,
        updatedAt: new Date().toISOString(),
        messages: s.messages.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: fullReply || '(Empty response)',
                latencyMs: elapsedMs,
                estimatedTokens: estTokens,
              }
            : m,
        ),
      }))
    } catch (err) {
      const elapsedMs = elapsed()
      const isAbort = err instanceof DOMException && err.name === 'AbortError'
      if (isAbort) {
        updateSession(sessionId, (s) => ({
          ...s,
          messages: s.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: m.content || '(Generation stopped)',
                  latencyMs: elapsedMs,
                }
              : m,
          ),
        }))
      } else {
        const message = parseApiError(err)
        recordModelUsage(effectiveModel, elapsedMs, false)
        updateSession(sessionId, (s) => ({
          ...s,
          messages: s.messages.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: message,
                  error: true,
                  latencyMs: elapsedMs,
                }
              : m,
          ),
        }))
      }
    } finally {
      abortRef.current = null
      setIsGenerating(false)
    }
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      void sendMessage()
    }
  }

  const tempPercent = (temperature / 2) * 100
  const maxTokensPercent = ((maxTokens - 64) / (4096 - 64)) * 100

  return (
    <AppLayout fullBleed>
      <div className="flex h-full min-h-[calc(100vh-3rem)] flex-col gap-5">
        <header>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
            Playground
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Test and compare responses from your registered models.
          </p>
        </header>

        {/* 3-pane Playground workspace */}
        <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-[240px_minmax(0,1fr)_270px] xl:grid-cols-[260px_minmax(0,1fr)_290px]">
          {/* Left: Recent Chats */}
          <Card className="flex flex-col p-4 max-h-[300px] lg:max-h-[calc(100vh-9.5rem)]">
            <button
              type="button"
              onClick={handleNewChat}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#ef1f2d]/60 bg-[#2b090d]/70 text-sm font-medium text-white shadow-[0_0_16px_rgba(239,31,45,0.18)] transition-all hover:border-[#ff3845] hover:bg-[#3e0d13] cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#ff4d58]" />
              <span>New Chat</span>
            </button>

            <h2 className="mt-5 mb-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Recent Chats
            </h2>

            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {sessions.length === 0 ? (
                <p className="rounded-lg border border-dashed border-white/10 px-3 py-4 text-center text-xs text-zinc-500">
                  Your conversations will appear here.
                </p>
              ) : (
                sessions.map((session) => {
                  const isActive = session.id === activeSession?.id
                  return (
                    <div
                      key={session.id}
                      onClick={() => handleSelectSession(session)}
                      className={`group flex items-start justify-between gap-2 rounded-lg px-3 py-2.5 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-[#ef1f2d]/16 border border-[#ef1f2d]/40 text-white'
                          : 'border border-transparent text-zinc-300 hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-2.5">
                        <MessageSquareText
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            isActive ? 'text-[#ff4d58]' : 'text-zinc-500'
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium">{session.title}</p>
                          <p className="mt-0.5 text-[11px] text-zinc-500">
                            {formatRelativeTime(session.updatedAt)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleDeleteSession(session.id)
                        }}
                        aria-label={`Delete chat ${session.title}`}
                        className="opacity-0 transition-opacity group-hover:opacity-100 rounded p-1 text-zinc-500 hover:bg-white/10 hover:text-[#ff6c76] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )
                })
              )}
            </div>
          </Card>

          {/* Center: Chat thread & composer */}
          <Card className="flex min-h-[520px] flex-col overflow-hidden lg:h-[calc(100vh-9.5rem)]">
            {/* Chat header bar */}
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <ProviderIcon
                  provider={effectiveProvider || 'ollama'}
                  modelId={effectiveModel}
                  className="h-5 w-5"
                />
                <span className="truncate font-mono text-sm font-medium text-white">
                  {effectiveModel || 'No model selected'}
                </span>
                {effectiveProvider && (
                  <span className="hidden rounded-md border border-white/12 bg-white/[0.05] px-2 py-0.5 text-[11px] text-zinc-300 sm:inline">
                    via {getProviderShortLabel(effectiveProvider)}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <Tooltip label={chatCopied ? 'Copied!' : 'Copy chat'}>
                  <button
                    type="button"
                    onClick={() => void handleCopyConversation()}
                    disabled={!activeSession || activeSession.messages.length === 0}
                    aria-label="Copy conversation"
                    className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40 cursor-pointer"
                  >
                    {chatCopied ? (
                      <Check className="h-4 w-4 text-[#42d674]" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </Tooltip>
                <Tooltip label="Delete chat">
                  <button
                    type="button"
                    onClick={() => activeSession && handleDeleteSession(activeSession.id)}
                    disabled={!activeSession}
                    aria-label="Delete active chat"
                    className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-[#ff6c76] disabled:opacity-40 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </Tooltip>
                <Tooltip label="Export JSON">
                  <button
                    type="button"
                    onClick={handleExportConversation}
                    disabled={!activeSession || activeSession.messages.length === 0}
                    aria-label="Export conversation as JSON"
                    className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white disabled:opacity-40 cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                </Tooltip>
              </div>
            </div>

            {/* Message list */}
            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
              {!activeSession || activeSession.messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-8 text-center">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#ef1f2d]/35 bg-[#ef1f2d]/10 text-[#ff4d58]">
                    <MessageSquareText className="h-6 w-6" />
                  </div>
                  <h2 className="text-base font-semibold text-white">
                    Start a conversation with {effectiveModel || 'your gateway'}
                  </h2>
                  <p className="mt-1 max-w-md text-xs text-zinc-400">
                    Requests hit <code className="font-mono text-zinc-300">POST /v1/chat/completions</code>{' '}
                    with {streaming ? 'SSE streaming enabled.' : 'standard JSON responses.'}
                  </p>
                  <div className="mt-6 flex max-w-xl flex-wrap justify-center gap-2">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void sendMessage(prompt)}
                        disabled={!apiOnline || !effectiveModel}
                        className="rounded-lg border border-white/12 bg-white/[0.04] px-3.5 py-2 text-xs text-zinc-200 transition-colors hover:border-[#ef1f2d]/55 hover:bg-[#ef1f2d]/10 hover:text-white disabled:opacity-45 cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeSession.messages.map((msg) =>
                  msg.role === 'user' ? (
                    <div key={msg.id} className="flex items-start justify-end gap-3">
                      <div className="max-w-[82%] rounded-xl border border-white/10 bg-[#1c1012] px-4 py-3 text-sm text-zinc-100">
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#ef1f2d]/45 bg-[#2a0a0f] text-[#ff8a92]">
                        <User className="h-4 w-4" />
                      </div>
                    </div>
                  ) : (
                    <div key={msg.id} className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/12 bg-black/50">
                        <ProviderIcon
                          provider={effectiveProvider || 'ollama'}
                          modelId={msg.model || effectiveModel}
                          className="h-4 w-4"
                        />
                      </div>
                      <div
                        className={`max-w-[86%] rounded-xl border px-4 py-3.5 ${
                          msg.error
                            ? 'border-[#ef1f2d]/50 bg-[#2e090f]/75'
                            : 'border-white/10 bg-[#130b0d]/95'
                        }`}
                      >
                        {msg.content ? (
                          <MessageContent content={msg.content} />
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-[#ff3845]" />
                            Generating…
                          </span>
                        )}

                        {msg.content && !msg.error && (
                          <div className="mt-3 flex items-center gap-2 border-t border-white/[0.06] pt-2.5 text-zinc-500">
                            <button
                              type="button"
                              onClick={() => void handleCopyMessage(msg.id, msg.content)}
                              aria-label="Copy response"
                              className="rounded p-1 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 cursor-pointer"
                            >
                              {copiedId === msg.id ? (
                                <Check className="h-3.5 w-3.5 text-[#42d674]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleFeedback(msg.id, 'up')}
                              aria-label="Helpful response"
                              className={`rounded p-1 transition-colors hover:bg-white/[0.06] cursor-pointer ${
                                msg.feedback === 'up' ? 'text-[#42d674]' : 'hover:text-zinc-200'
                              }`}
                            >
                              <ThumbsUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleFeedback(msg.id, 'down')}
                              aria-label="Unhelpful response"
                              className={`rounded p-1 transition-colors hover:bg-white/[0.06] cursor-pointer ${
                                msg.feedback === 'down' ? 'text-[#ff6c76]' : 'hover:text-zinc-200'
                              }`}
                            >
                              <ThumbsDown className="h-3.5 w-3.5" />
                            </button>
                            {msg.latencyMs !== undefined && (
                              <span className="ml-auto font-mono text-[11px] text-zinc-500">
                                {formatLatencySeconds(msg.latencyMs)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ),
                )
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer */}
            <div className="border-t border-white/[0.08] p-3.5 sm:px-5 sm:py-4">
              <div className="flex items-end gap-2.5 rounded-xl border border-[#ef1f2d]/35 bg-[#090405]/90 px-3.5 py-2.5 focus-within:border-[#ff3845]/75">
                <textarea
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    apiOnline
                      ? 'Type a message… (Enter to send, Shift+Enter for newline)'
                      : 'Gateway offline — start backend on port 8000'
                  }
                  disabled={!effectiveModel}
                  className="max-h-32 flex-1 resize-none bg-transparent py-1 text-sm text-white placeholder:text-zinc-500 outline-none"
                />
                {isGenerating ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    aria-label="Stop generation"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#ff4d58]/60 bg-[#3a0b12] text-white transition-colors hover:bg-[#52101a] cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void sendMessage()}
                    disabled={!input.trim() || !effectiveModel}
                    aria-label="Send message"
                    className="sb-btn-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white disabled:opacity-40 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </Card>

          {/* Right: Model & Parameters Panel */}
          <Card className="flex flex-col justify-between gap-5 p-5 lg:h-[calc(100vh-9.5rem)] lg:overflow-y-auto">
            <div className="space-y-6">
              <div>
                <h2 className="mb-3.5 text-sm font-semibold text-white">Model &amp; Provider</h2>
                <div className="space-y-3">
                  <Select
                    id="pg-provider"
                    label="Provider"
                    value={effectiveProvider}
                    onChange={(e) => handleProviderChange(e.target.value)}
                    disabled={providers.length === 0}
                    options={
                      providers.length > 0
                        ? providers.map((p) => ({ value: p, label: getProviderShortLabel(p) }))
                        : [{ value: '', label: 'Unavailable' }]
                    }
                  />
                  <Select
                    id="pg-model"
                    label="Model"
                    value={effectiveModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    disabled={providerModels.length === 0}
                    options={
                      providerModels.length > 0
                        ? providerModels.map((m) => ({ value: m.id, label: m.id }))
                        : [{ value: '', label: 'Unavailable' }]
                    }
                  />

                  {activeMeta && (
                    <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/35 px-3 py-2 text-xs text-zinc-400">
                      <Info className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                      <span>{activeMeta.runtimeNote}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-white/[0.08] pt-5">
                <h2 className="mb-4 text-sm font-semibold text-white">Parameters</h2>

                <div className="space-y-4">
                  {/* Temperature */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label htmlFor="pg-temp" className="text-xs font-medium text-zinc-300">
                        Temperature
                      </label>
                      <span className="rounded-md border border-white/12 bg-black/50 px-2 py-0.5 font-mono text-xs text-white">
                        {temperature.toFixed(1)}
                      </span>
                    </div>
                    <input
                      id="pg-temp"
                      type="range"
                      min={0}
                      max={2}
                      step={0.1}
                      value={temperature}
                      onChange={(e) => setTemperature(parseFloat(e.target.value))}
                      className="sb-slider"
                      style={{
                        background: `linear-gradient(90deg, #ef1f2d ${tempPercent}%, rgba(255,255,255,0.14) ${tempPercent}%)`,
                      }}
                    />
                  </div>

                  {/* Max Tokens */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <label htmlFor="pg-tokens" className="text-xs font-medium text-zinc-300">
                        Max Tokens
                      </label>
                      <span className="rounded-md border border-white/12 bg-black/50 px-2 py-0.5 font-mono text-xs text-white">
                        {maxTokens}
                      </span>
                    </div>
                    <input
                      id="pg-tokens"
                      type="range"
                      min={64}
                      max={4096}
                      step={64}
                      value={maxTokens}
                      onChange={(e) => setMaxTokens(parseInt(e.target.value, 10))}
                      className="sb-slider"
                      style={{
                        background: `linear-gradient(90deg, #ef1f2d ${maxTokensPercent}%, rgba(255,255,255,0.14) ${maxTokensPercent}%)`,
                      }}
                    />
                  </div>

                  {/* Streaming Toggle */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-medium text-zinc-300">Streaming</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={streaming}
                      onClick={() => setStreaming((v) => !v)}
                      className={`relative h-6 w-11 rounded-full border transition-colors cursor-pointer ${
                        streaming
                          ? 'border-[#ff4d58] bg-[#ef1f2d]'
                          : 'border-white/20 bg-white/10'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
                          streaming ? 'translate-x-5.5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Collapsible System Prompt */}
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => setShowSystemPrompt((v) => !v)}
                      className="text-xs font-medium text-zinc-400 transition-colors hover:text-[#ff6c76] cursor-pointer"
                    >
                      {showSystemPrompt ? '− Hide system prompt' : '+ Add system prompt'}
                    </button>
                    {showSystemPrompt && (
                      <textarea
                        rows={3}
                        value={systemPrompt}
                        onChange={(e) => setSystemPrompt(e.target.value)}
                        placeholder="You are a concise, helpful assistant."
                        className="mt-2 w-full resize-none rounded-lg border border-white/14 bg-[#0b0607] p-2.5 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-[#ef1f2d]/70"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Live telemetry box */}
            <div className="rounded-xl border border-white/10 bg-black/40 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-zinc-400">
                  <Zap className="h-3.5 w-3.5 text-[#ff3845]" />
                  Response Time
                </span>
                <span className="font-mono font-medium text-white">
                  {formatLatencySeconds(lastLatencyMs)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-zinc-400">
                  <Layers className="h-3.5 w-3.5 text-[#ff3845]" />
                  Tokens (est.)
                </span>
                <span className="font-mono font-medium text-white">
                  {lastTokensEst ?? '—'}
                </span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </AppLayout>
  )
}
