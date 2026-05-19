'use client'

import { useState, useEffect } from 'react'
import { GasStats } from '@/lib/types'
import { api } from '@/lib/api-client'

export function useGasStats(refreshInterval?: number) {
  const [data, setData] = useState<GasStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Normalize the API response: flatten summary fields to the top level
  // API shape: { summary: {...}, gas_by_action: [...], daily_activity: [...] }
  // Component shape: { total_transactions, total_volume_eth, gas_by_action, ... }
  function normalize(raw: any): GasStats {
    const r = raw?.data ?? raw
    return {
      ...(r?.summary ?? {}),
      gas_by_action: r?.gas_by_action ?? [],
      daily_activity: r?.daily_activity ?? [],
    } as GasStats
  }

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true)
        const result = await api.getGasStats()
        setData(normalize(result))
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch stats')
        setData(null)
      } finally {
        setLoading(false)
      }
    }

    fetchStats()

    if (refreshInterval) {
      const interval = setInterval(fetchStats, refreshInterval)
      return () => clearInterval(interval)
    }
  }, [refreshInterval])

  const refetch = async () => {
    try {
      setLoading(true)
      const result = await api.getGasStats()
      setData(normalize(result))
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch stats')
    } finally {
      setLoading(false)
    }
  }

  return { data, loading, error, refetch }
}
