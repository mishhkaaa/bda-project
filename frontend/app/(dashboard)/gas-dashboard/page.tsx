'use client'

import { useState, useEffect } from 'react'
import { useGasStats } from '@/hooks/useGasStats'
import { useTransactions } from '@/hooks/useTransactions'
import { StatCards } from '@/components/dashboard/stat-cards'
import { GasChart } from '@/components/dashboard/gas-chart'
import { ActivityChart } from '@/components/dashboard/activity-chart'
import { TransactionTable } from '@/components/dashboard/transaction-table'
import { Button } from '@/components/ui/button'
import { RefreshCw } from 'lucide-react'

export default function GasDashboardPage() {
  const { data: stats, loading: statsLoading, refetch: refetchStats } = useGasStats(30000) // Refresh every 30s
  const { data: transactions, loading: txLoading } = useTransactions({ limit: '20' }, 30000)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await refetchStats()
    setIsRefreshing(false)
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Gas Analytics Dashboard</h1>
          <p className="text-muted-foreground mt-2">
            Real-time insights into network gas usage and transaction patterns
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="gap-2 border-border/50 hover:border-accent/50"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Stats Cards */}
      <StatCards stats={stats} loading={statsLoading} />

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <GasChart stats={stats} loading={statsLoading} />
        <ActivityChart stats={stats} loading={statsLoading} />
      </div>

      {/* Transaction Table */}
      <TransactionTable transactions={transactions} loading={txLoading} />

      {/* Footer Info */}
      <div className="text-xs text-muted-foreground text-center py-4">
        Data updates automatically every 30 seconds
      </div>
    </div>
  )
}
