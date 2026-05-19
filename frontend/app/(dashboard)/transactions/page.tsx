'use client'

import { useState, useMemo } from 'react'
import { useTransactions } from '@/hooks/useTransactions'
import { useWeb3 } from '@/context/web3-context'
import { useMarketplace } from '@/hooks/useMarketplace'
import { Transaction } from '@/lib/types'
import { formatDate } from '@/lib/format'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { Loader2, RefreshCw, ExternalLink, Wallet } from 'lucide-react'

const TYPE_COLORS: Record<string, string> = {
  list:     'bg-blue-500/20 text-blue-300 border-blue-500/30',
  purchase: 'bg-green-500/20 text-green-300 border-green-500/30',
  withdraw: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  dispute:  'bg-red-500/20 text-red-300 border-red-500/30',
  resolve:  'bg-purple-500/20 text-purple-300 border-purple-500/30',
}

const STATUS_COLORS: Record<string, string> = {
  success: 'bg-green-500/20 text-green-300',
  failed:  'bg-red-500/20 text-red-300',
}

function short(hash: string) {
  if (!hash || hash.length < 12) return hash
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`
}

function TxRow({ tx }: { tx: Transaction }) {
  return (
    <TableRow className="border-border/30 hover:bg-accent/5 font-mono text-xs">
      <TableCell>
        <a
          href={`http://localhost:8545`}
          title={tx.tx_hash}
          className="text-accent hover:underline flex items-center gap-1"
        >
          {short(tx.tx_hash)}
          <ExternalLink className="w-3 h-3 opacity-50" />
        </a>
      </TableCell>
      <TableCell>
        <Badge className={`text-xs ${TYPE_COLORS[tx.tx_type] ?? 'bg-gray-500/20 text-gray-300'}`}>
          {tx.tx_type}
        </Badge>
      </TableCell>
      <TableCell className="text-muted-foreground" title={tx.sender_address}>
        {short(tx.sender_address)}
      </TableCell>
      <TableCell className="text-right">
        {tx.dataset_id != null ? `#${tx.dataset_id}` : '—'}
      </TableCell>
      <TableCell className="text-right">
        {tx.gas_used.toLocaleString()}
      </TableCell>
      <TableCell className="text-right">
        {parseFloat(tx.tx_cost_eth || '0').toFixed(6)} ETH
      </TableCell>
      <TableCell>
        <Badge className={`text-xs ${STATUS_COLORS[tx.status] ?? ''}`}>
          {tx.status}
        </Badge>
      </TableCell>
      <TableCell className="text-muted-foreground font-sans text-xs">
        {formatDate(tx.timestamp)}
      </TableCell>
    </TableRow>
  )
}

export default function TransactionsPage() {
  const { connected, account } = useWeb3()
  const { withdrawFunds, loading: withdrawing, lastReceipt } = useMarketplace()

  const [typeFilter, setTypeFilter] = useState('')
  const [myOnly, setMyOnly] = useState(false)
  const [addressSearch, setAddressSearch] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const filters = useMemo(() => {
    const f: Record<string, string> = { limit: '100' }
    if (typeFilter) f.type = typeFilter
    if (myOnly && account) f.address = account
    if (addressSearch) f.address = addressSearch
    return f
  }, [typeFilter, myOnly, account, addressSearch, refreshKey])

  const { data: transactions, loading } = useTransactions(filters, 0)

  const handleWithdraw = async () => {
    if (!connected) { alert('Connect your wallet first'); return }
    try { await withdrawFunds() }
    catch (e: any) { if (!e.message?.includes('user rejected')) alert(e.reason ?? e.message) }
  }

  const txTypes = ['list', 'purchase', 'withdraw', 'dispute', 'resolve']

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Transactions</h1>
          <p className="text-muted-foreground mt-1">Full on-chain activity log</p>
        </div>
        <div className="flex gap-3">
          {connected && (
            <Button
              onClick={handleWithdraw}
              disabled={withdrawing}
              variant="outline"
              className="border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
            >
              {withdrawing
                ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Waiting…</>
                : <><Wallet className="w-4 h-4 mr-2" />Withdraw Funds</>}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRefreshKey(k => k + 1)}
            className="border-border/50 hover:border-accent/50"
          >
            <RefreshCw className="w-4 h-4 mr-2" />Refresh
          </Button>
        </div>
      </div>

      {/* Withdraw receipt */}
      {lastReceipt?.action === 'Withdraw Funds' && (
        <Card className="border-amber-500/40 bg-amber-500/10">
          <CardContent className="py-3 text-sm">
            <p className="text-amber-300 font-semibold">Withdrawal confirmed!</p>
            <p className="text-muted-foreground font-mono text-xs mt-1">{lastReceipt.txHash}</p>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card className="border-border/50">
        <CardContent className="py-4 flex flex-wrap gap-3 items-center">
          <span className="text-sm text-muted-foreground font-medium">Filter by type:</span>
          <Button
            size="sm"
            variant={typeFilter === '' ? 'default' : 'outline'}
            onClick={() => setTypeFilter('')}
            className="h-8"
          >All</Button>
          {txTypes.map(t => (
            <Button
              key={t}
              size="sm"
              variant={typeFilter === t ? 'default' : 'outline'}
              onClick={() => setTypeFilter(t)}
              className={`h-8 capitalize ${TYPE_COLORS[t]}`}
            >{t}</Button>
          ))}

          <div className="ml-auto flex gap-2 items-center">
            {connected && (
              <Button
                size="sm"
                variant={myOnly ? 'default' : 'outline'}
                onClick={() => { setMyOnly(v => !v); setAddressSearch('') }}
                className="h-8"
              >My TXs only</Button>
            )}
            <Input
              placeholder="Filter by address…"
              value={addressSearch}
              onChange={e => { setAddressSearch(e.target.value); setMyOnly(false) }}
              className="h-8 w-52 bg-input border-border/50 text-xs font-mono"
            />
          </div>
        </CardContent>
      </Card>

      {/* Summary counts */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {txTypes.map(t => {
          const count = transactions.filter(tx => tx.tx_type === t).length
          return (
            <Card key={t} className={`border-border/50 cursor-pointer hover:border-accent/40 transition-colors ${typeFilter === t ? 'ring-1 ring-accent/50' : ''}`}
              onClick={() => setTypeFilter(typeFilter === t ? '' : t)}>
              <CardContent className="py-3 text-center">
                <p className="text-xs text-muted-foreground capitalize mb-1">{t}</p>
                <p className="text-2xl font-bold">{count}</p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Table */}
      <Card className="border-border/50 overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">
            {loading ? 'Loading…' : `${transactions.length} transaction${transactions.length !== 1 ? 's' : ''}`}
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {loading ? (
            <div className="space-y-3 p-6">
              {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : transactions.length === 0 ? (
            <p className="text-center text-muted-foreground py-12 text-sm">No transactions found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border/50">
                  <TableHead>TX Hash</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Sender</TableHead>
                  <TableHead className="text-right">Dataset</TableHead>
                  <TableHead className="text-right">Gas Used</TableHead>
                  <TableHead className="text-right">Cost (ETH)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map(tx => <TxRow key={tx._id || tx.tx_hash} tx={tx} />)}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
