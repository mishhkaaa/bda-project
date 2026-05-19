import { DEPLOYED_MARKETPLACE_ADDRESS } from './deployed-contract'

// Chain IDs
export const CHAINS = {
  ETHEREUM: 1,
  SEPOLIA: 11155111,
  POLYGON: 137,
  ARBITRUM: 42161,
  HARDHAT: 31337,
} as const

// Contract Addresses
export const CONTRACT_ADDRESSES = {
  MARKETPLACE: {
    [CHAINS.ETHEREUM]: '0x0000000000000000000000000000000000000000',
    [CHAINS.SEPOLIA]: '0x0000000000000000000000000000000000000000',
    [CHAINS.HARDHAT]: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
  },
  DATASET_REGISTRY: {
    [CHAINS.ETHEREUM]: '0x0000000000000000000000000000000000000000',
    [CHAINS.SEPOLIA]: '0x0000000000000000000000000000000000000000',
    [CHAINS.HARDHAT]: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
  },
} as const

// Convenience: the active contract address (Hardhat for development)
export const MARKETPLACE_ADDRESS =
  process.env.NEXT_PUBLIC_MARKETPLACE_ADDRESS ||
  DEPLOYED_MARKETPLACE_ADDRESS ||
  CONTRACT_ADDRESSES.MARKETPLACE[CHAINS.HARDHAT]

// Gas estimation constants
export const GAS_ESTIMATES = {
  LIST_DATASET: 150000,
  PURCHASE_DATASET: 100000,
  WITHDRAW: 75000,
  DISPUTE: 200000,
} as const

// API endpoints
export const API_ENDPOINTS = {
  DATASETS: '/api/datasets',
  TRANSACTIONS: '/api/transactions',
  GAS_STATS: '/api/transactions/stats',
} as const

// UI Constants
export const UI = {
  TOAST_DURATION: 3000,
  REFRESH_INTERVAL: 30000, // 30 seconds
  DEBOUNCE_DELAY: 500,
} as const

// Categories for datasets
export const DATASET_CATEGORIES = [
  'Healthcare',
  'Finance',
  'Retail',
  'Technology',
  'Transportation',
  'Energy',
  'Real Estate',
  'Agriculture',
  'Education',
  'Sports',
] as const

// Transaction types
export const TRANSACTION_TYPES = {
  LIST: 'list',
  PURCHASE: 'purchase',
  WITHDRAW: 'withdraw',
  DISPUTE: 'dispute',
} as const

// Links
export const EXTERNAL_LINKS = {
  ETHERSCAN_TX: (txHash: string) => `https://etherscan.io/tx/${txHash}`,
  ETHERSCAN_ADDRESS: (address: string) => `https://etherscan.io/address/${address}`,
  METAMASK_DOWNLOAD: 'https://metamask.io/download',
} as const

// Error Messages
export const ERROR_MESSAGES = {
  WALLET_NOT_CONNECTED: 'Please connect your wallet first',
  INVALID_ADDRESS: 'Invalid Ethereum address',
  INSUFFICIENT_BALANCE: 'Insufficient balance for this transaction',
  TRANSACTION_FAILED: 'Transaction failed. Please try again.',
  API_ERROR: 'Failed to fetch data. Please try again.',
  METAMASK_REQUIRED: 'Please install MetaMask to use this feature',
} as const

// Success Messages
export const SUCCESS_MESSAGES = {
  WALLET_CONNECTED: 'Wallet connected successfully',
  DATASET_LISTED: 'Dataset listed successfully',
  DATASET_PURCHASED: 'Dataset purchased successfully',
  DATASET_DELETED: 'Dataset deleted successfully',
} as const
