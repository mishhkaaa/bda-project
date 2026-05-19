export interface Dataset {
  // MongoDB document ID (string)
  _id: string
  // On-chain integer ID
  dataset_id: number
  // Keep id as optional alias for compatibility
  id?: string
  title: string
  description: string
  seller_address: string
  // Keep seller as optional alias
  seller?: string
  price_eth: string
  purchase_count: number
  category?: string
  ipfs_hash?: string
  tags?: string[]
  created_at?: string
  is_active?: boolean
  // Keep active as optional alias
  active?: boolean
  tx_hash?: string
}

export interface Transaction {
  _id: string
  tx_hash: string
  tx_type: string          // "list" | "purchase" | "withdraw" | "dispute" | "resolve"
  sender_address: string
  dataset_id?: number | null
  purchase_id?: number | null
  gas_used: number
  gas_price_gwei: string
  tx_cost_eth: string      // decimal string e.g. "0.00036"
  block_number?: number | null
  status: string           // "success" | "failed"
  timestamp: string        // ISO string
}

export interface GasStats {
  // Summary fields (from API response .summary)
  total_transactions: number
  total_datasets: number
  total_volume_eth: number
  unique_sellers: number
  unique_buyers: number
  // Array fields (from API response root)
  gas_by_action: Array<{
    _id: string        // tx_type e.g. "list", "purchase"
    count: number
    total_gas: number
    avg_gas: number
  }>
  daily_activity: Array<{
    date: string       // "YYYY-MM-DD"
    count: number
    total_gas: number
  }>
}

export interface ApiResponse<T> {
  data?: T
  error?: string
  message?: string
}
