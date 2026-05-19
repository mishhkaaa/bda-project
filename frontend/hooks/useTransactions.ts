'use client'

import { useState, useEffect } from 'react'
import { Transaction } from '@/lib/types'
import { api } from '@/lib/api-client'

export function useTransactions(filters?: Record<string, string>, refreshInterval?: number) {
  const [data, setData] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const filtersKey = JSON.stringify(filters ?? {})

  useEffect(() => {
    const fetchTransactions = async () => {
      try {
        setLoading(true)
        const result = await api.getTransactions(filters)
        setData(Array.isArray(result) ? result as Transaction[] : [])
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch transactions')
        setData([])
      } finally {
        setLoading(false)
      }
    }

    fetchTransactions()

    if (refreshInterval) {
      const interval = setInterval(fetchTransactions, refreshInterval)
      return () => clearInterval(interval)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey, refreshInterval])

  return { data, loading, error }
}
