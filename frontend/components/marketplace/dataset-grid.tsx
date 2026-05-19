'use client'

import { Dataset } from '@/lib/types'
import { DatasetCard } from './dataset-card'
import { Skeleton } from '@/components/ui/skeleton'
import { Empty } from '@/components/ui/empty'

interface DatasetGridProps {
  datasets: Dataset[]
  loading?: boolean
  onBuy?: (dataset: Dataset) => void
  buyingId?: string
}

export function DatasetGrid({ datasets, loading, onBuy, buyingId }: DatasetGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-4">
            <Skeleton className="h-40 w-full rounded-lg" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    )
  }

  if (datasets.length === 0) {
    return (
      <Empty
        title="No Datasets Found"
        description="Try adjusting your filters or check back later for new datasets."
      />
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {datasets.map((dataset) => (
        <DatasetCard
          key={dataset._id || String(dataset.dataset_id)}
          dataset={dataset}
          onBuy={onBuy}
          isLoading={buyingId === (dataset._id || String(dataset.dataset_id))}
        />
      ))}
    </div>
  )
}
