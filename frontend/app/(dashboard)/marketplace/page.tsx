'use client'

import { useState, useCallback, useMemo } from 'react'
import { useDatasets } from '@/hooks/useDatasets'
import { useMarketplace, TxReceipt } from '@/hooks/useMarketplace'
import { useWeb3 } from '@/context/web3-context'
import { Dataset } from '@/lib/types'
import { DatasetGrid } from '@/components/marketplace/dataset-grid'
import { SearchFilters } from '@/components/marketplace/search-filters'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { FieldGroup, FieldLabel } from '@/components/ui/field'
import { Card, CardContent } from '@/components/ui/card'
import { CheckCircle, XCircle, Loader2 } from 'lucide-react'

// ── TX Receipt Banner ─────────────────────────────────────────────────────────
function ReceiptBanner({ receipt, onClose }: { receipt: TxReceipt; onClose: () => void }) {
  return (
    <Card className="border-green-500/40 bg-green-500/10">
      <CardContent className="py-4 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <CheckCircle className="w-5 h-5 text-green-400 mt-0.5 shrink-0" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-green-300">{receipt.action} — Confirmed</p>
            <p className="text-muted-foreground font-mono break-all">TX: {receipt.txHash}</p>
            <p className="text-muted-foreground">
              Gas used: <span className="text-foreground">{receipt.gasUsed.toLocaleString()}</span>
              &nbsp;·&nbsp;
              Cost: <span className="text-foreground">{parseFloat(receipt.txCostEth).toFixed(6)} ETH</span>
              {receipt.datasetId && <>&nbsp;·&nbsp;Dataset ID: <span className="text-foreground">#{receipt.datasetId}</span></>}
            </p>
          </div>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground shrink-0">✕</button>
      </CardContent>
    </Card>
  )
}

// ── Error Banner ──────────────────────────────────────────────────────────────
function ErrorBanner({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <Card className="border-red-500/40 bg-red-500/10">
      <CardContent className="py-4 flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
          <div className="text-sm">
            <p className="font-semibold text-red-300">Transaction Failed</p>
            <p className="text-muted-foreground mt-1">{message}</p>
          </div>
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground shrink-0">✕</button>
      </CardContent>
    </Card>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function MarketplacePage() {
  const { connected, account } = useWeb3()
  const { listDataset, purchaseDataset, loading: txLoading, error: txError, lastReceipt } = useMarketplace()

  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All Categories')
  const [buyingId, setBuyingId] = useState<string | null>(null)
  const [listingOpen, setListingOpen] = useState(false)
  const [receipt, setReceipt] = useState<TxReceipt | null>(null)
  const [localError, setLocalError] = useState<string | null>(null)

  const filters = useMemo(() => {
    const f: Record<string, string> = {}
    if (search) f.search = search
    if (category && category !== 'All Categories') f.category = category
    return f
  }, [search, category])

  const { data: datasets, loading: datasetsLoading, } = useDatasets(filters)

  const handleBuy = useCallback(async (dataset: Dataset) => {
    if (!connected) { alert('Connect your wallet first'); return }
    if (dataset.seller_address?.toLowerCase() === account?.toLowerCase()) {
      alert('You cannot purchase your own dataset'); return
    }
    const id = dataset._id || String(dataset.dataset_id)
    setBuyingId(id)
    setLocalError(null)
    try {
      // This opens MetaMask → user confirms ETH transfer there
      const result = await purchaseDataset(dataset.dataset_id, dataset.price_eth)
      setReceipt(result)
    } catch (e: any) {
      if (!e.message?.includes('user rejected')) {
        setLocalError(e.reason ?? e.shortMessage ?? e.message)
      }
    } finally {
      setBuyingId(null)
    }
  }, [connected, account, purchaseDataset])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <div>
          <h1 className="text-4xl font-bold text-foreground">Data Marketplace</h1>
          <p className="text-muted-foreground mt-2">
            Browse and purchase datasets. Every transaction goes through MetaMask.
          </p>
        </div>
        <div className="flex gap-3 flex-wrap items-center">
          {connected ? (
            <Button
              onClick={() => setListingOpen(true)}
              className="bg-gradient-to-r from-accent to-primary hover:from-accent/80 hover:to-primary/80"
            >
              List New Dataset
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground italic">Connect your wallet to list or buy datasets</p>
          )}
        </div>
      </div>

      {/* Receipt / Error banners */}
      {receipt && <ReceiptBanner receipt={receipt} onClose={() => setReceipt(null)} />}
      {(localError || txError) && (
        <ErrorBanner message={localError ?? txError ?? ''} onClose={() => setLocalError(null)} />
      )}

      {/* Search and Filters */}
      <SearchFilters onSearch={setSearch} onCategoryChange={setCategory} selectedCategory={category} />

      {/* Datasets Grid */}
      <DatasetGrid
        datasets={datasets}
        loading={datasetsLoading}
        onBuy={handleBuy}
        buyingId={buyingId || ''}
      />

      {/* List Dataset Dialog */}
      <Dialog open={listingOpen} onOpenChange={setListingOpen}>
        <DialogContent className="border-border/50">
          <DialogHeader>
            <DialogTitle>List New Dataset</DialogTitle>
            <DialogDescription>
              Fill in the details — MetaMask will open to confirm the on-chain transaction.
            </DialogDescription>
          </DialogHeader>
          <ListDatasetForm
            onClose={() => setListingOpen(false)}
            onSuccess={(r) => { setListingOpen(false); setReceipt(r) }}
            listDataset={listDataset}
            loading={txLoading}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ── List Dataset Form ─────────────────────────────────────────────────────────
function ListDatasetForm({
  onClose, onSuccess, listDataset, loading,
}: {
  onClose: () => void
  onSuccess: (r: TxReceipt) => void
  listDataset: ReturnType<typeof useMarketplace>['listDataset']
  loading: boolean
}) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    category: '',
    ipfsHash: '',
    tags: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(null)
    setSubmitting(true)
    try {
      // Opens MetaMask popup — user approves there
      const receipt = await listDataset({
        title: formData.title,
        ipfsHash: formData.ipfsHash || `Qm${Math.random().toString(36).slice(2, 48)}`, // mock hash if empty
        priceEth: formData.price,
        description: formData.description,
        category: formData.category || 'General',
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : [],
      })
      onSuccess(receipt)
    } catch (e: any) {
      if (!e.message?.includes('user rejected')) {
        setErr(e.reason ?? e.shortMessage ?? e.message)
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {err && <p className="text-sm text-red-400 bg-red-500/10 px-3 py-2 rounded-md">{err}</p>}

      <FieldGroup>
        <FieldLabel>Dataset Title *</FieldLabel>
        <Input placeholder="E.g., Customer Purchase History" value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          required className="bg-input border-border/50 focus:border-accent/50" />
      </FieldGroup>

      <FieldGroup>
        <FieldLabel>Description *</FieldLabel>
        <Textarea placeholder="Describe your dataset..." value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          required className="bg-input border-border/50 focus:border-accent/50 resize-none" />
      </FieldGroup>

      <FieldGroup>
        <FieldLabel>IPFS Hash</FieldLabel>
        <Input placeholder="QmXoypiz... (leave blank for demo mock)" value={formData.ipfsHash}
          onChange={(e) => setFormData({ ...formData, ipfsHash: e.target.value })}
          className="bg-input border-border/50 focus:border-accent/50 font-mono text-sm" />
      </FieldGroup>

      <div className="grid grid-cols-2 gap-3">
        <FieldGroup>
          <FieldLabel>Price (ETH) *</FieldLabel>
          <Input type="number" step="0.001" min="0.001" placeholder="0.05" value={formData.price}
            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
            required className="bg-input border-border/50 focus:border-accent/50" />
        </FieldGroup>
        <FieldGroup>
          <FieldLabel>Category</FieldLabel>
          <Input placeholder="Finance, Science…" value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            className="bg-input border-border/50 focus:border-accent/50" />
        </FieldGroup>
      </div>

      <FieldGroup>
        <FieldLabel>Tags (comma-separated)</FieldLabel>
        <Input placeholder="finance, 2024, quarterly" value={formData.tags}
          onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
          className="bg-input border-border/50 focus:border-accent/50" />
      </FieldGroup>

      <div className="flex gap-3 justify-end pt-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
        <Button type="submit" disabled={submitting}
          className="bg-gradient-to-r from-secondary to-accent hover:from-secondary/80 hover:to-accent/80">
          {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Waiting for MetaMask…</> : 'List on Chain'}
        </Button>
      </div>
    </form>
  )
}
