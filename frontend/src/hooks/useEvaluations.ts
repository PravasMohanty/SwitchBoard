import { useMemo } from 'react'
import { useGateway } from './useGateway'

export function useEvaluations() {
  const {
    evaluations,
    evaluationsLoading,
    evaluationsError,
    refreshEvaluations,
    runQuickEvaluation,
  } = useGateway()

  const stats = useMemo(() => {
    const evaluatedModels = new Set<string>()
    let bestScore: number | null = null
    let bestModel: string | null = null

    for (const exp of evaluations) {
      for (const summary of exp.summaries) {
        evaluatedModels.add(summary.model_id)
        if (
          summary.average_judge_score !== null &&
          (bestScore === null || summary.average_judge_score > bestScore)
        ) {
          bestScore = summary.average_judge_score
          bestModel = summary.model_id
        }
      }
      if (exp.summaries.length === 0) {
        for (const modelId of exp.model_ids) {
          evaluatedModels.add(modelId)
        }
      }
    }

    return {
      totalRuns: evaluations.length,
      modelsEvaluated: evaluatedModels.size,
      bestScore,
      bestModel,
      latestExperiment: evaluations[0] ?? null,
    }
  }, [evaluations])

  return {
    evaluations,
    stats,
    loading: evaluationsLoading,
    error: evaluationsError,
    refreshEvaluations,
    runQuickEvaluation,
  }
}
