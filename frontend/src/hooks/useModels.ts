import { useMemo } from 'react'
import { useGateway } from './useGateway'

export function useModels() {
  const { models, modelsLoading, modelsError, lastUpdatedAt, refreshModels } = useGateway()

  const providers = useMemo(() => {
    const unique = new Set<string>()
    for (const model of models) {
      unique.add(model.owned_by)
    }
    return Array.from(unique)
  }, [models])

  const groupedByProvider = useMemo(() => {
    const map = new Map<string, typeof models>()
    for (const model of models) {
      const list = map.get(model.owned_by) ?? []
      list.push(model)
      map.set(model.owned_by, list)
    }
    return map
  }, [models])

  return {
    models,
    providers,
    groupedByProvider,
    loading: modelsLoading,
    error: modelsError,
    lastUpdatedAt,
    refreshModels,
  }
}
