export type ExperimentStatus = 'pending' | 'running' | 'completed' | 'failed'

export interface BenchmarkDefinition {
  id: string
  name: string
  shortName: string
  description: string
  examplesCount: number
  evaluationMethod: 'llm_judge' | 'exact_match' | 'code_execution'
  metricLabel: string
}

export interface CreateExperimentRequest {
  name: string
  benchmark_id: string
  model_ids: string[]
  system_prompt?: string | null
}

export interface EvaluationSampleResult {
  model_id: string
  row_index: number
  input: string
  expected_output: string | null
  output: string | null
  latency_ms: number | null
  prompt_tokens: number | null
  completion_tokens: number | null
  semantic_similarity: number | null
  judge_score: number | null
  error: string | null
  evaluation_error: string | null
}

export interface ModelEvaluationSummary {
  model_id: string
  total_samples: number
  successful_samples: number
  failed_samples: number
  average_latency_ms: number | null
  p95_latency_ms: number | null
  total_prompt_tokens: number
  total_completion_tokens: number
  average_semantic_similarity: number | null
  average_judge_score: number | null
}

export interface ExperimentResponse {
  id: string
  name: string
  status: ExperimentStatus
  model_ids: string[]
  dataset_size: number
  created_at: string
  completed_at: string | null
  results: EvaluationSampleResult[]
  summaries: ModelEvaluationSummary[]
}
