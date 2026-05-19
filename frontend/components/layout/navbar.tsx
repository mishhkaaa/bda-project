'use client'

import Link from 'next/link'
import { WalletConnect } from '@/components/web3/wallet-connect'

export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 border-b border-border/50 bg-background/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-primary flex items-center justify-center">
              <span className="text-white font-bold text-sm">DM</span>
            </div>
            <span className="font-bold text-lg hidden sm:inline text-foreground group-hover:text-accent transition-colors">
              DataMarketplace
            </span>
          </Link>

          <div className="flex items-center gap-6">
            <Link
              href="/marketplace"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Marketplace
            </Link>
            <Link
              href="/transactions"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Transactions
            </Link>
            <Link
              href="/gas-dashboard"
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Gas Analytics
            </Link>
          </div>

          <WalletConnect />
        </div>
      </div>
    </nav>
  )
}
