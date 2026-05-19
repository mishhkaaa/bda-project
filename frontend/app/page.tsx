'use client'

import Link from 'next/link'
import { useWeb3 } from '@/context/web3-context'
import { WalletConnect } from '@/components/web3/wallet-connect'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ArrowRight, BarChart3, Zap, ShieldCheck } from 'lucide-react'

export default function LandingPage() {
  const { connected } = useWeb3()

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="border-b border-border/50 bg-background/95 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-primary flex items-center justify-center">
              <span className="text-white font-bold text-sm">DM</span>
            </div>
            <span className="font-bold text-lg text-foreground">DataMarketplace</span>
          </Link>
          <WalletConnect />
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-32 space-y-8">
        <div className="space-y-6 text-center max-w-3xl mx-auto">
          <div className="inline-block">
            <span className="text-sm font-medium text-accent bg-accent/10 px-3 py-1 rounded-full">
              Decentralized Data Exchange
            </span>
          </div>
          <h1 className="text-5xl sm:text-6xl font-bold text-foreground leading-tight">
            Trade Datasets On-Chain
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Secure, transparent data marketplace powered by blockchain. List, buy, and sell datasets with real-time gas analytics.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
            <Link href="/marketplace">
              <Button size="lg" className="bg-gradient-to-r from-accent to-primary hover:from-accent/80 hover:to-primary/80">
                {connected ? 'Go to Marketplace' : 'Connect & Explore'}
                <ArrowRight className="ml-2 w-4 h-4" />
              </Button>
            </Link>
            <Link href="/gas-dashboard">
              <Button
                size="lg"
                variant="outline"
                className="border-border/50 hover:border-accent/50"
              >
                View Gas Analytics
              </Button>
            </Link>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-12">
          <FeatureCard
            icon={<ShieldCheck className="w-6 h-6" />}
            title="Decentralized"
            description="Transparent smart contracts ensure trustless transactions without intermediaries"
          />
          <FeatureCard
            icon={<BarChart3 className="w-6 h-6" />}
            title="Analytics"
            description="Real-time gas usage insights and network activity monitoring"
          />
          <FeatureCard
            icon={<Zap className="w-6 h-6" />}
            title="Fast Trading"
            description="Seamless MetaMask integration for instant dataset transactions"
          />
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-border/50 bg-gradient-to-b from-transparent to-accent/5">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center space-y-6">
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground">
            Ready to Start Trading?
          </h2>
          <p className="text-lg text-muted-foreground">
            Connect your MetaMask wallet and explore the world of decentralized data exchange.
          </p>
          <div className="flex gap-4 justify-center flex-col sm:flex-row">
            <Link href="/marketplace">
              <Button size="lg" className="bg-gradient-to-r from-secondary to-accent hover:from-secondary/80 hover:to-accent/80 w-full sm:w-auto">
                Explore Marketplace
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center text-sm text-muted-foreground">
          <p>DataMarketplace © 2024. Built with Web3 technology.</p>
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <Card className="border-border/50 bg-gradient-to-br from-background to-accent/5 hover:border-accent/30 transition-all group">
      <CardHeader>
        <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center text-accent group-hover:bg-accent/20 group-hover:text-accent transition-all mb-4">
          {icon}
        </div>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <CardDescription className="text-muted-foreground">{description}</CardDescription>
      </CardContent>
    </Card>
  )
}
