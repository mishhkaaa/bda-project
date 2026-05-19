'use client'

import { GasStats } from '@/lib/types'
import { formatGasNumber } from '@/lib/format'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { TrendingUp } from 'lucide-react'

interface StatCardsProps {
  stats: GasStats | null
  loading?: boolean
}

export function StatCards({ stats, loading }: StatCardsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i} className="border-border/50">
            <CardHeader>
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (!stats) {
    return null
  }

  const statItems = [
    {
      label: 'Total Transactions',
      value: stats.total_transactions,
      icon: TrendingUp,
      color: 'from-blue-500/20 to-blue-600/20',
      accentColor: 'text-blue-400',
    },
    {
      label: 'Total Datasets',
      value: stats.total_datasets,
      icon: TrendingUp,
      color: 'from-cyan-500/20 to-cyan-600/20',
      accentColor: 'text-cyan-400',
    },
    {
      label: 'Total Volume',
      value: `${stats.total_volume_eth.toFixed(4)} ETH`,
      icon: TrendingUp,
      color: 'from-amber-500/20 to-amber-600/20',
      accentColor: 'text-amber-400',
    },
    {
      label: 'Sellers',
      value: stats.unique_sellers,
      icon: TrendingUp,
      color: 'from-purple-500/20 to-purple-600/20',
      accentColor: 'text-purple-400',
    },
    {
      label: 'Buyers',
      value: stats.unique_buyers,
      icon: TrendingUp,
      color: 'from-pink-500/20 to-pink-600/20',
      accentColor: 'text-pink-400',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      {statItems.map((item, i) => {
        const Icon = item.icon
        return (
          <Card key={i} className={`border-border/50 bg-gradient-to-br ${item.color} overflow-hidden`}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {item.label}
                </CardTitle>
                <Icon className={`w-4 h-4 ${item.accentColor}`} />
              </div>
            </CardHeader>
            <CardContent>
              <p className={`text-2xl font-bold ${item.accentColor}`}>
                {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
              </p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
