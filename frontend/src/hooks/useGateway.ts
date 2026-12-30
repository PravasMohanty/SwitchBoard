import { useContext } from 'react'
import { GatewayContext, type GatewayContextValue } from '../context/gateway-context'

export function useGateway(): GatewayContextValue {
  const ctx = useContext(GatewayContext)
  if (!ctx) {
    throw new Error('useGateway must be used within a GatewayProvider.')
  }
  return ctx
}
