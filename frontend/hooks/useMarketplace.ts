'use client'

import { useState, useCallback } from 'react'
import { BrowserProvider, Contract, parseEther, formatEther } from 'ethers'
import { CHAINS, MARKETPLACE_ADDRESS } from '@/lib/constants'
import { MARKETPLACE_ABI } from '@/lib/web3-utils'
import { api } from '@/lib/api-client'

export interface TxReceipt {
  action: string
  txHash: string
  gasUsed: number
  txCostEth: string
  datasetId?: number
  purchaseId?: number
}

const HARDHAT_CHAIN_HEX = '0x7a69'

async function ensureHardhatNetwork() {
  if (!window.ethereum?.request) return

  const currentChainHex = await window.ethereum.request({ method: 'eth_chainId' })
  const currentChainId =
    typeof currentChainHex === 'string' ? parseInt(currentChainHex, 16) : null

  if (currentChainId === CHAINS.HARDHAT) return

  try {
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: HARDHAT_CHAIN_HEX }],
    })
  } catch (switchErr: any) {
    if (switchErr?.code !== 4902) throw switchErr

    await window.ethereum.request({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: HARDHAT_CHAIN_HEX,
          chainName: 'Hardhat Localhost',
          nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
          rpcUrls: ['http://127.0.0.1:8545'],
        },
      ],
    })
  }
}

async function getSigner() {
  if (!window.ethereum) throw new Error('MetaMask not installed')

  await ensureHardhatNetwork()

  const provider = new BrowserProvider(window.ethereum)
  const signer = await provider.getSigner()
  const network = await provider.getNetwork()
  const chainId = Number(network.chainId)

  if (chainId !== CHAINS.HARDHAT) {
    throw new Error(
      `Wrong network (chainId ${chainId}). Switch MetaMask to Hardhat Localhost (31337).`
    )
  }

  const contract = new Contract(MARKETPLACE_ADDRESS, MARKETPLACE_ABI, signer)
  const code = await provider.getCode(MARKETPLACE_ADDRESS)
  if (code === '0x') {
    throw new Error(
      `No contract deployed at ${MARKETPLACE_ADDRESS} on chain ${chainId}. ` +
      'Run: cd blockchain && npm run deploy && npm run seed'
    )
  }

  return { provider, signer, contract }
}

function extractGas(receipt: any) {
  const gasUsed = Number(receipt.gasUsed)
  const gasPrice = receipt.gasPrice ?? 0n
  const gasPriceGwei = formatEther(gasPrice * 1_000_000_000n)
  const txCostEth = formatEther(receipt.gasUsed * gasPrice)
  return { gasUsed, gasPriceGwei, txCostEth }
}

function parseEvent(receipt: any, contract: Contract, eventName: string) {
  return receipt.logs
    .map((log: any) => {
      try { return contract.interface.parseLog(log) } catch { return null }
    })
    .find((e: any) => e?.name === eventName)
}

async function postTx(body: Record<string, unknown>) {
  try { await api.logTransaction(body) } catch (e) { console.warn('TX log failed:', e) }
}

export function useMarketplace() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastReceipt, setLastReceipt] = useState<TxReceipt | null>(null)

  // ── List a dataset ──────────────────────────────────────────────────────
  const listDataset = useCallback(async (params: {
    title: string
    ipfsHash: string
    priceEth: string
    description?: string
    category?: string
    tags?: string[]
  }) => {
    setLoading(true); setError(null)
    try {
      const { signer, contract } = await getSigner()
      const tx = await contract.listDataset(params.title, params.ipfsHash, parseEther(params.priceEth))
      const receipt = await tx.wait()

      const event = parseEvent(receipt, contract, 'DatasetListed')
      const datasetId = event ? Number(event.args.datasetId) : null
      const { gasUsed, gasPriceGwei, txCostEth } = extractGas(receipt)
      const address = await signer.getAddress()

      // POST metadata to Flask
      try {
        await api.createDataset({
          dataset_id: datasetId,
          title: params.title,
          description: params.description ?? '',
          ipfs_hash: params.ipfsHash,
          price_eth: params.priceEth,
          seller_address: address,
          category: params.category ?? 'General',
          tags: params.tags ?? [],
          tx_hash: receipt.hash,
        })
      } catch (e) { console.warn('Dataset metadata POST failed:', e) }

      await postTx({
        tx_hash: receipt.hash, tx_type: 'list', sender_address: address,
        dataset_id: datasetId, gas_used: gasUsed, gas_price_gwei: gasPriceGwei,
        tx_cost_eth: txCostEth, block_number: receipt.blockNumber, status: 'success',
      })

      const result: TxReceipt = { action: 'List Dataset', txHash: receipt.hash, gasUsed, txCostEth, datasetId: datasetId ?? undefined }
      setLastReceipt(result)
      return result
    } catch (e: any) {
      const msg = e.reason ?? e.shortMessage ?? e.message ?? String(e)
      setError(msg); throw e
    } finally { setLoading(false) }
  }, [])

  // ── Purchase a dataset ──────────────────────────────────────────────────
  const purchaseDataset = useCallback(async (datasetId: number, _priceEthHint: string) => {
    setLoading(true); setError(null)
    try {
      const { signer, contract } = await getSigner()

      // Always read the EXACT wei price from the contract — never trust the DB string.
      let onChainDataset: any
      try {
        onChainDataset = await contract.getDataset(datasetId)
      } catch (callErr: any) {
        const reason =
          callErr?.reason ??
          callErr?.shortMessage ??
          callErr?.message ??
          String(callErr)
        throw new Error(
          `Failed to read dataset #${datasetId} from contract ${MARKETPLACE_ADDRESS}. ${reason}`
        )
      }
      if (!onChainDataset.isActive) {
        throw new Error(
          `Dataset #${datasetId} is not active on-chain at ${MARKETPLACE_ADDRESS}. ` +
          'Run: cd blockchain && npm run seed'
        )
      }
      const exactPriceWei: bigint = onChainDataset.price

      const tx = await contract.purchaseDataset(datasetId, { value: exactPriceWei })
      const receipt = await tx.wait()

      const event = parseEvent(receipt, contract, 'DatasetPurchased')
      const purchaseId = event ? Number(event.args.purchaseId) : null
      const { gasUsed, gasPriceGwei, txCostEth } = extractGas(receipt)
      const address = await signer.getAddress()

      await postTx({
        tx_hash: receipt.hash, tx_type: 'purchase', sender_address: address,
        dataset_id: datasetId, purchase_id: purchaseId,
        gas_used: gasUsed, gas_price_gwei: gasPriceGwei,
        tx_cost_eth: formatEther(exactPriceWei),   // cost = price paid
        block_number: receipt.blockNumber, status: 'success',
      })

      const result: TxReceipt = { action: 'Purchase Dataset', txHash: receipt.hash, gasUsed, txCostEth, datasetId, purchaseId: purchaseId ?? undefined }
      setLastReceipt(result)
      return result
    } catch (e: any) {
      const msg = e.reason ?? e.shortMessage ?? e.message ?? String(e)
      setError(msg); throw e
    } finally { setLoading(false) }
  }, [])

  // ── Withdraw funds ──────────────────────────────────────────────────────
  const withdrawFunds = useCallback(async () => {
    setLoading(true); setError(null)
    try {
      const { signer, contract } = await getSigner()
      const tx = await contract.withdrawFunds()
      const receipt = await tx.wait()
      const { gasUsed, gasPriceGwei, txCostEth } = extractGas(receipt)
      const address = await signer.getAddress()

      await postTx({
        tx_hash: receipt.hash, tx_type: 'withdraw', sender_address: address,
        gas_used: gasUsed, gas_price_gwei: gasPriceGwei,
        tx_cost_eth: txCostEth, block_number: receipt.blockNumber, status: 'success',
      })

      const result: TxReceipt = { action: 'Withdraw Funds', txHash: receipt.hash, gasUsed, txCostEth }
      setLastReceipt(result)
      return result
    } catch (e: any) {
      const msg = e.reason ?? e.shortMessage ?? e.message ?? String(e)
      setError(msg); throw e
    } finally { setLoading(false) }
  }, [])

  // ── Get seller's claimable balance ──────────────────────────────────────
  const getSellerBalance = useCallback(async (address: string): Promise<string> => {
    try {
      if (!window.ethereum) return '0'
      const provider = new BrowserProvider(window.ethereum)
      const contract = new Contract(MARKETPLACE_ADDRESS, MARKETPLACE_ABI, provider)
      const wei = await contract.getSellerBalance(address)
      return formatEther(wei)
    } catch { return '0' }
  }, [])

  return { loading, error, lastReceipt, listDataset, purchaseDataset, withdrawFunds, getSellerBalance }
}
