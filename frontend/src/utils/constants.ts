import type { GatewayEndpointDoc } from '../types/api'
import type { BenchmarkDefinition } from '../types/evaluation'
import type { ModelMetadata } from '../types/model'

export const APP_VERSION = 'v1.0.0'
export const GITHUB_REPO_URL = 'https://github.com/PravasMohanty/SwitchBoard'

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export const STORAGE_KEYS = {
  chatSessions: 'switchboard.playground.sessions.v1',
  modelUsage: 'switchboard.instance.usage.v1',
} as const

// Mirrors backend/app/evaluation/benchmarks.py so requests match exact benchmark IDs
export const BENCHMARKS: BenchmarkDefinition[] = [
  {
    id: 'reasoning',
    name: 'Reasoning & Problem Solving',
    shortName: 'Reasoning',
    description: 'Tests multi-step logical and mathematical problem solving.',
    examplesCount: 2,
    evaluationMethod: 'llm_judge',
    metricLabel: 'Judge Score (0 – 1)',
  },
  {
    id: 'research',
    name: 'Research & Information Synthesis',
    shortName: 'Research',
    description: 'Tests factual understanding, synthesis and completeness.',
    examplesCount: 2,
    evaluationMethod: 'llm_judge',
    metricLabel: 'Judge Score (0 – 1)',
  },
  {
    id: 'coding',
    name: 'Coding & Software Engineering',
    shortName: 'Coding',
    description: 'Tests code generation and programming problem solving.',
    examplesCount: 2,
    evaluationMethod: 'llm_judge',
    metricLabel: 'Judge Score (0 – 1)',
  },
  {
    id: 'data_analysis',
    name: 'Data Analysis & Mathematics',
    shortName: 'Data Analysis',
    description: 'Tests numerical accuracy and interpretation.',
    examplesCount: 2,
    evaluationMethod: 'llm_judge',
    metricLabel: 'Judge Score (0 – 1)',
  },
  {
    id: 'writing',
    name: 'Writing & Communication',
    shortName: 'Writing',
    description: 'Tests clarity, coherence and instruction following.',
    examplesCount: 2,
    evaluationMethod: 'llm_judge',
    metricLabel: 'Judge Score (0 – 1)',
  },
]

export const GATEWAY_ENDPOINTS: GatewayEndpointDoc[] = [
  {
    method: 'GET',
    path: '/health',
    summary: 'Health check for the gateway',
    description: 'Returns gateway readiness status and confirmation message.',
    tag: 'Health',
  },
  {
    method: 'GET',
    path: '/v1/models',
    summary: 'List registered models and providers',
    description: 'Lists every model registered in the active provider registry.',
    tag: 'Models',
  },
  {
    method: 'POST',
    path: '/v1/chat/completions',
    summary: 'Generate a chat completion (supports streaming)',
    description: 'OpenAI-compatible completion endpoint supporting SSE streaming via stream: true.',
    tag: 'Chat',
  },
  {
    method: 'POST',
    path: '/api/evaluations',
    summary: 'Create an evaluation experiment',
    description: 'Queues an in-memory benchmark experiment for one or more registered models.',
    tag: 'Evaluations',
  },
  {
    method: 'GET',
    path: '/api/evaluations',
    summary: 'List evaluation experiments',
    description: 'Returns all experiments and their summaries currently held in memory.',
    tag: 'Evaluations',
  },
  {
    method: 'POST',
    path: '/api/evaluations/{id}/run',
    summary: 'Execute an evaluation experiment',
    description: 'Runs the selected benchmark against the target models and scores outputs using the local LLM judge.',
    tag: 'Evaluations',
  },
]

export const PROVIDER_LABELS: Record<string, string> = {
  ollama: 'Ollama',
  gemini: 'Google Gemini',
  openai: 'OpenAI',
}

export const PROVIDER_SHORT_LABELS: Record<string, string> = {
  ollama: 'Ollama',
  gemini: 'Gemini',
  openai: 'OpenAI',
}

export const MODEL_METADATA_CATALOG: Record<string, ModelMetadata> = {
  'qwen2.5:3b': {
    providerLabel: 'Ollama',
    description: 'Compact Qwen 2.5 model served locally via Ollama for fast chat and reasoning.',
    parameterSize: '3B',
    parameterLabel: '3 Billion',
    contextLength: '32K tokens',
    capabilities: ['Chat', 'Reasoning', 'Streaming'],
    runtimeNote: 'Local model via Ollama.',
  },
  'gemini-3.5-flash-lite': {
    providerLabel: 'Google Gemini',
    description: 'Fast, lightweight Gemini model routed through the Google Gen AI SDK.',
    parameterSize: 'Lite',
    parameterLabel: 'Cloud API',
    contextLength: '1M tokens',
    capabilities: ['Chat', 'Reasoning', 'Streaming'],
    runtimeNote: 'Cloud model via Google Gemini API.',
  },
  'gemini-2.5-flash-lite': {
    providerLabel: 'Google Gemini',
    description: 'Fast and efficient Gemini model routed through the Google Gen AI SDK.',
    parameterSize: 'Lite',
    parameterLabel: 'Cloud API',
    contextLength: '1M tokens',
    capabilities: ['Chat', 'Reasoning', 'Streaming'],
    runtimeNote: 'Cloud model via Google Gemini API.',
  },
  'gpt-4o-mini': {
    providerLabel: 'OpenAI',
    description: 'Affordable, capable OpenAI chat model routed through the AsyncOpenAI SDK.',
    parameterSize: 'Mini',
    parameterLabel: 'Cloud API',
    contextLength: '128K tokens',
    capabilities: ['Chat', 'Reasoning', 'Streaming'],
    runtimeNote: 'Cloud model via OpenAI API.',
  },
}

export function getModelMetadata(modelId: string, provider: string): ModelMetadata {
  const known = MODEL_METADATA_CATALOG[modelId]
  if (known) return known

  const label = PROVIDER_LABELS[provider] || provider
  return {
    providerLabel: label,
    description: `Registered ${label} model exposed through the SwitchBoard gateway.`,
    parameterSize: 'API',
    parameterLabel: 'External / Local',
    contextLength: 'Provider default',
    capabilities: ['Chat', 'Streaming'],
    runtimeNote: `Routed via ${label}.`,
  }
}

export function getProviderLabel(provider: string): string {
  return PROVIDER_LABELS[provider.toLowerCase()] || provider
}

export function getProviderShortLabel(provider: string): string {
  return PROVIDER_SHORT_LABELS[provider.toLowerCase()] || provider
}
