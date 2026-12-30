import { Check, Copy, ExternalLink, Terminal } from 'lucide-react'
import { useState } from 'react'
import { PageHeader } from '../../components/common/PageHeader'
import { AppLayout } from '../../components/layout/AppLayout'
import { Badge } from '../../components/ui/Badge'
import { Card } from '../../components/ui/Card'
import { useGateway } from '../../hooks/useGateway'
import { BENCHMARKS, GATEWAY_ENDPOINTS, GITHUB_REPO_URL } from '../../utils/constants'

const SNIPPETS = {
  chat: `curl -X POST http://localhost:8000/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "qwen2.5:3b",
    "messages": [
      { "role": "user", "content": "Explain RAG in simple terms." }
    ],
    "temperature": 0.7,
    "stream": false
  }'`,
  stream: `curl -N -X POST http://localhost:8000/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "qwen2.5:3b",
    "messages": [
      { "role": "user", "content": "Write a haiku about latency." }
    ],
    "stream": true
  }'`,
  eval: `curl -X POST http://localhost:8000/api/evaluations \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Reasoning Benchmark",
    "benchmark_id": "reasoning",
    "model_ids": ["qwen2.5:3b"]
  }'`,
} as const

type SnippetKey = keyof typeof SNIPPETS

function CopySnippetButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="inline-flex items-center gap-1.5 rounded-md border border-white/14 bg-white/[0.05] px-2.5 py-1 text-xs text-zinc-200 transition-colors hover:border-[#ef1f2d]/60 hover:text-white cursor-pointer"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-[#42d674]" /> : <Copy className="h-3.5 w-3.5" />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

export function Docs() {
  const { apiOnline } = useGateway()
  const [activeSnippet, setActiveSnippet] = useState<SnippetKey>('chat')

  return (
    <AppLayout>
      <div className="space-y-6">
        <PageHeader
          title="API Docs"
          subtitle="Reference for SwitchBoard's OpenAI-compatible gateway and evaluation endpoints."
          actions={
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="sb-btn-ghost inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-medium text-zinc-200"
            >
              <span>Repository</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          }
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <Card className="p-5 lg:col-span-2">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-white">Endpoints</h2>
              <Badge variant={apiOnline ? 'success' : 'danger'} dot>
                {apiOnline ? 'Gateway Online' : 'Gateway Offline'}
              </Badge>
            </div>

            <div className="divide-y divide-white/[0.07]">
              {GATEWAY_ENDPOINTS.map((ep) => (
                <div
                  key={`${ep.method}-${ep.path}`}
                  className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Badge variant={ep.method === 'GET' ? 'methodGet' : 'methodPost'} className="w-14 justify-center">
                      {ep.method}
                    </Badge>
                    <code className="truncate font-mono text-sm text-white">{ep.path}</code>
                  </div>
                  <p className="text-xs text-zinc-400 sm:text-right">{ep.summary}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-base font-semibold text-white">Model Routing Rules</h2>
            <p className="mt-1 text-xs text-zinc-400">
              Requests are routed by model ID prefix in <code className="font-mono text-zinc-300">ModelRouter</code>.
            </p>
            <div className="mt-4 space-y-2.5">
              {[
                { prefix: 'qwen*', provider: 'Ollama (Local)', note: 'Always registered' },
                { prefix: 'gemini*', provider: 'Google Gemini', note: 'Requires GEMINI_API_KEY' },
                { prefix: 'gpt-*', provider: 'OpenAI', note: 'Requires OPENAI_API_KEY' },
              ].map((rule) => (
                <div
                  key={rule.prefix}
                  className="rounded-lg border border-white/10 bg-black/30 px-3.5 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <code className="font-mono text-xs text-[#ff6c76]">{rule.prefix}</code>
                    <span className="text-xs font-medium text-white">{rule.provider}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-500">{rule.note}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <Card className="p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-[#ff3845]" />
              <h2 className="text-base font-semibold text-white">Quickstart Requests</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'chat', label: 'Chat Completion' },
                  { id: 'stream', label: 'SSE Streaming' },
                  { id: 'eval', label: 'Create Evaluation' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSnippet(tab.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    activeSnippet === tab.id
                      ? 'bg-[#ef1f2d]/22 text-white border border-[#ef1f2d]/55'
                      : 'border border-white/10 bg-white/[0.03] text-zinc-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <CopySnippetButton text={SNIPPETS[activeSnippet]} />
            </div>
          </div>

          <pre className="mt-4 overflow-x-auto rounded-xl border border-white/10 bg-[#050304] p-4 font-mono text-xs leading-relaxed text-zinc-200">
            <code>{SNIPPETS[activeSnippet]}</code>
          </pre>
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-semibold text-white">Built-in Evaluation Suites</h2>
          <p className="mt-1 text-xs text-zinc-400">
            All suites are judged via <code className="font-mono text-zinc-300">local_llm_judge</code> (qwen2.5:3b) with a normalized 0–1 score.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {BENCHMARKS.map((bench) => (
              <div
                key={bench.id}
                className="rounded-lg border border-white/10 bg-black/30 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-white">{bench.shortName}</span>
                  <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-[#ff737d]">
                    {bench.id}
                  </code>
                </div>
                <p className="mt-1.5 text-xs text-zinc-400">{bench.description}</p>
                <p className="mt-2 text-[11px] text-zinc-500">
                  {bench.examplesCount} examples · {bench.metricLabel}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppLayout>
  )
}
