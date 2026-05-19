'use client'

import { Transaction } from '@/lib/types'
import { formatAddress, formatDate, formatGasNumber } from '@/lib/format'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Empty } from '@/components/ui/empty'

interface TransactionTableProps {
  transactions: Transaction[]
  loading?: boolean
}

function ActionBadge({ action }: { action: string }) {
  const variants: Record<string, string> = {
    list: 'bg-blue-500/20 text-blue-300',
    purchase: 'bg-green-500/20 text-green-300',
    withdraw: 'bg-amber-500/20 text-amber-300',
    dispute: 'bg-red-500/20 text-red-300',
  }

  return (
    <Badge className={variants[action] || 'bg-gray-500/20 text-gray-300'}>
      {action.charAt(0).toUpperCase() + action.slice(1)}
    </Badge>
  )
}

export function TransactionTable({ transactions, loading }: TransactionTableProps) {
  if (loading) {
    return (
      <Card className="border-border/50">
        <CardHeader>
          <Skeleton className="h-6 w-40" />
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  if (transactions.length === 0) {
    return (
      <Card className="border-border/50">
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <Empty
            title="No Transactions"
            description="No transaction history available yet."
          />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-border/50 overflow-hidden">
      <CardHeader>
        <CardTitle>Recent Transactions</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50">
              <TableHead>TX Hash</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Sender</TableHead>
              <TableHead className="text-right">Gas Used</TableHead>
              <TableHead className="text-right">Cost</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.slice(0, 10).map((tx) => (
              <TableRow key={tx.tx_hash} className="border-border/30 hover:bg-accent/5">
                <TableCell className="font-mono text-sm">
                  <a
                    href={`https://etherscan.io/tx/${tx.tx_hash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:underline"
                  >
                    {formatAddress(tx.tx_hash)}
                  </a>
                </TableCell>
                <TableCell>
                  <ActionBadge action={tx.tx_type} />
                </TableCell>
                <TableCell className="font-mono text-sm">
                  {formatAddress(tx.sender_address)}
                </TableCell>
                <TableCell className="text-right text-sm">
                  {formatGasNumber(tx.gas_used)}
                </TableCell>
                <TableCell className="text-right text-sm">
                  {parseFloat(tx.tx_cost_eth || '0').toFixed(6)} ETH
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatDate(tx.timestamp)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
