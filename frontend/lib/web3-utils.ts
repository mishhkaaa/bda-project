import { BrowserProvider, Contract, ethers } from 'ethers'

export async function getProvider(): Promise<BrowserProvider | null> {
  if (typeof window === 'undefined' || !window.ethereum) {
    return null
  }
  return new BrowserProvider(window.ethereum)
}

export async function getSigner(provider: BrowserProvider) {
  return await provider.getSigner()
}

export async function getAccountBalance(address: string, provider: BrowserProvider): Promise<string> {
  const balance = await provider.getBalance(address)
  return ethers.formatEther(balance)
}

export async function getChainId(provider: BrowserProvider): Promise<number> {
  const network = await provider.getNetwork()
  return Number(network.chainId)
}

export interface TransactionResult {
  hash: string
  gasUsed: string
  gasPrice: string
  from: string
  to: string | null
  value: string
  blockNumber: number | null
}

export async function getTransactionDetails(
  txHash: string,
  provider: BrowserProvider
): Promise<TransactionResult | null> {
  const tx = await provider.getTransactionReceipt(txHash)
  if (!tx) return null

  return {
    hash: tx.hash,
    gasUsed: tx.gasUsed.toString(),
    gasPrice: tx.gasPrice.toString(),
    from: tx.from,
    to: tx.to,
    value: '0', // Not available in receipt
    blockNumber: tx.blockNumber,
  }
}

export function isValidAddress(address: string): boolean {
  try {
    return ethers.isAddress(address)
  } catch {
    return false
  }
}

// Real DataMarketplace.sol ABI
export const MARKETPLACE_ABI = [
  // State reads
  'function datasetCount() view returns (uint256)',
  'function purchaseCount() view returns (uint256)',
  'function getDataset(uint256 _datasetId) view returns (tuple(uint256 id, address seller, string title, string ipfsHash, uint256 price, bool isActive, uint256 purchaseCount))',
  'function getAllDatasets() view returns (tuple(uint256 id, address seller, string title, string ipfsHash, uint256 price, bool isActive, uint256 purchaseCount)[])',
  'function getPurchase(uint256 _purchaseId) view returns (tuple(address buyer, uint256 datasetId, uint256 amount, bool disputed, bool resolved))',
  'function getSellerBalance(address _seller) view returns (uint256)',
  'function hasPurchased(address buyer, uint256 datasetId) view returns (bool)',
  'function sellerBalance(address) view returns (uint256)',
  // Transactions
  'function listDataset(string _title, string _ipfsHash, uint256 _price) returns (uint256)',
  'function purchaseDataset(uint256 _datasetId) payable returns (uint256)',
  'function withdrawFunds()',
  'function raiseDispute(uint256 _purchaseId)',
  'function resolveDispute(uint256 _purchaseId, bool _refundBuyer)',
  // Events
  'event DatasetListed(uint256 indexed datasetId, address indexed seller, string title, string ipfsHash, uint256 price)',
  'event DatasetPurchased(uint256 indexed purchaseId, uint256 indexed datasetId, address indexed buyer, uint256 amount)',
  'event FundsWithdrawn(address indexed seller, uint256 amount)',
  'event DisputeRaised(uint256 indexed purchaseId, address indexed buyer)',
  'event DisputeResolved(uint256 indexed purchaseId, bool refundBuyer)',
]

export function getContractABI(_contractType: 'marketplace' | 'dataset') {
  return MARKETPLACE_ABI
}

export async function signMessage(
  signer: any,
  message: string
): Promise<string> {
  return await signer.signMessage(ethers.toUtf8Bytes(message))
}

export async function verifyMessage(
  message: string,
  signature: string,
  address: string
): Promise<boolean> {
  try {
    const recoveredAddress = ethers.verifyMessage(
      ethers.toUtf8Bytes(message),
      signature
    )
    return recoveredAddress.toLowerCase() === address.toLowerCase()
  } catch {
    return false
  }
}
