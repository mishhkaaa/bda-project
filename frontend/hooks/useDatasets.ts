'use client'

import { useState, useEffect } from 'react'
import { Dataset } from '@/lib/types'
import { api } from '@/lib/api-client'

export function useDatasets(filters?: Record<string, string>) {
  const [data, setData] = useState<Dataset[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Serialize filters to a stable string so a new object reference each render
  // does not cause an infinite fetch loop
  const filtersKey = JSON.stringify(filters ?? {})

  useEffect(() => {
    const fetchDatasets = async () => {
      try {
        setLoading(true)
        const result = await api.getDatasets(filters)
        setData(Array.isArray(result) ? result as Dataset[] : [])
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch datasets')
        setData([])
      } finally {
        setLoading(false)
      }
    }

    fetchDatasets()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey])

  return { data, loading, error }
}
