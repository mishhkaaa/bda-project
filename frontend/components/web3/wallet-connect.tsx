'use client'

import { useWeb3 } from '@/context/web3-context'
import { formatAddress } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'

export function WalletConnect() {
  const { account, connected, connect, disconnect, loading } = useWeb3()

  if (connected && account) {
    return (
      <div className="flex items-center gap-3">
        <div className="px-4 py-2 bg-accent/10 border border-accent/20 rounded-lg">
          <p className="text-sm font-medium text-foreground">{formatAddress(account)}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={disconnect}
          className="border-destructive/50 text-destructive hover:bg-destructive/10"
        >
          Disconnect
        </Button>
      </div>
    )
  }

  return (
    <Button
      onClick={connect}
      disabled={loading}
      className="bg-gradient-to-r from-accent to-primary hover:from-accent/80 hover:to-primary/80"
    >
      {loading ? (
        <>
          <Spinner className="w-4 h-4 mr-2" />
          Connecting...
        </>
      ) : (
        'Connect Wallet'
      )}
    </Button>
  )
}
