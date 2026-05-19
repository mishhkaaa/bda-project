'use client'

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react'
import { BrowserProvider, Contract } from 'ethers'

interface Web3ContextType {
  account: string | null
  connected: boolean
  chainId: number | null
  connect: () => Promise<void>
  disconnect: () => void
  loading: boolean
  provider: BrowserProvider | null
}

const Web3Context = createContext<Web3ContextType | undefined>(undefined)

export function Web3Provider({ children }: { children: React.ReactNode }) {
  const [account, setAccount] = useState<string | null>(null)
  const [connected, setConnected] = useState(false)
  const [chainId, setChainId] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [provider, setProvider] = useState<BrowserProvider | null>(null)

  useEffect(() => {
    checkConnection()
    if (typeof window !== 'undefined' && window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged)
      window.ethereum.on('chainChanged', handleChainChanged)
    }
    return () => {
      if (typeof window !== 'undefined' && window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged)
        window.ethereum.removeListener('chainChanged', handleChainChanged)
      }
    }
  }, [])

  const handleAccountsChanged = (accounts: string[]) => {
    if (accounts.length === 0) {
      setConnected(false)
      setAccount(null)
    } else {
      setAccount(accounts[0])
    }
  }

  const handleChainChanged = (chainIdHex: string) => {
    setChainId(parseInt(chainIdHex, 16))
  }

  const checkConnection = useCallback(async () => {
    if (typeof window === 'undefined' || !window.ethereum) return

    try {
      const accounts = await window.ethereum.request({ method: 'eth_accounts' })
      if (accounts && accounts.length > 0) {
        const newProvider = new BrowserProvider(window.ethereum)
        const network = await newProvider.getNetwork()
        setProvider(newProvider)
        setAccount(accounts[0])
        setChainId(Number(network.chainId))
        setConnected(true)
      }
    } catch (error) {
      console.error('Error checking connection:', error)
    }
  }, [])

  const connect = useCallback(async () => {
    if (typeof window === 'undefined' || !window.ethereum) {
      alert('Please install MetaMask')
      return
    }

    setLoading(true)
    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts',
      })

      const newProvider = new BrowserProvider(window.ethereum)
      const network = await newProvider.getNetwork()

      setProvider(newProvider)
      setAccount(accounts[0])
      setChainId(Number(network.chainId))
      setConnected(true)
    } catch (error) {
      console.error('Error connecting wallet:', error)
      setConnected(false)
    } finally {
      setLoading(false)
    }
  }, [])

  const disconnect = useCallback(() => {
    setAccount(null)
    setConnected(false)
    setChainId(null)
    setProvider(null)
  }, [])

  const value: Web3ContextType = {
    account,
    connected,
    chainId,
    connect,
    disconnect,
    loading,
    provider,
  }

  return <Web3Context.Provider value={value}>{children}</Web3Context.Provider>
}

export function useWeb3() {
  const context = useContext(Web3Context)
  if (!context) {
    throw new Error('useWeb3 must be used within Web3Provider')
  }
  return context
}
