'use client'

import { GasStats } from '@/lib/types'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'

interface GasChartProps {
  stats: GasStats | null
  loading?: boolean
}

export function GasChart({ stats, loading }: GasChartProps) {
  if (loading) {
    return (
      <Card className="border-border/50">
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-80 w-full" />
        </CardContent>
      </Card>
    )
  }

  if (!stats || !stats.gas_by_action) {
    return null
  }

  const data = Object.entries(stats.gas_by_action).map(([action, metrics]) => ({
    action: action.charAt(0).toUpperCase() + action.slice(1),
    count: metrics.count,
    totalGas: metrics.total_gas,
    avgGas: Math.round(metrics.avg_gas),
  }))

  return (
    <Card className="border-border/50">
      <CardHeader>
        <CardTitle className="text-lg">Gas Usage by Action Type</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,100,100,0.1)" />
            <XAxis
              dataKey="action"
              tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 12 }}
            />
            <YAxis
              yAxisId="left"
              tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 12 }}
              label={{ value: 'Gas Count', angle: -90, position: 'insideLeft' }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fill: 'rgba(255,255,255,0.7)', fontSize: 12 }}
              label={{ value: 'Total Gas', angle: 90, position: 'insideRight' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: 'rgba(20,20,30,0.9)',
                border: '1px solid rgba(100,200,255,0.3)',
                borderRadius: '8px',
              }}
              formatter={(value: any) => value.toLocaleString()}
            />
            <Legend />
            <Bar yAxisId="left" dataKey="count" fill="rgb(100, 200, 255)" name="Transaction Count" />
            <Bar
              yAxisId="right"
              dataKey="totalGas"
              fill="rgb(245, 158, 11)"
              name="Total Gas"
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
