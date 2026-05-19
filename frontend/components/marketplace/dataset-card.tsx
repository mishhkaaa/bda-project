'use client'

import { Dataset } from '@/lib/types'
import { formatAddress, formatEth, truncateText } from '@/lib/format'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

interface DatasetCardProps {
  dataset: Dataset
  onBuy?: (dataset: Dataset) => void
  isLoading?: boolean
}

export function DatasetCard({ dataset, onBuy, isLoading }: DatasetCardProps) {
  return (
    <Card className="group h-full flex flex-col border-border/50 hover:border-accent/50 transition-all hover:shadow-lg hover:shadow-accent/20">
      <CardHeader className="flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg line-clamp-2 group-hover:text-accent transition-colors">
              {dataset.title}
            </CardTitle>
            <CardDescription className="mt-1 text-xs text-muted-foreground">
              {formatAddress(dataset.seller)}
            </CardDescription>
          </div>
          {dataset.category && (
            <Badge variant="secondary" className="ml-auto shrink-0">
              {dataset.category}
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground mt-3 line-clamp-2">
          {truncateText(dataset.description, 100)}
        </p>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between pt-4 border-t border-border/30">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Price</p>
            <p className="text-lg font-semibold text-accent mt-1">{dataset.price_eth} ETH</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground uppercase tracking-wide">Purchases</p>
            <p className="text-lg font-semibold text-foreground mt-1">{dataset.purchase_count}</p>
          </div>
        </div>

        {dataset.tags && dataset.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {dataset.tags.slice(0, 3).map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        <Button
          onClick={() => onBuy?.(dataset)}
          disabled={isLoading}
          className="w-full bg-gradient-to-r from-secondary to-accent hover:from-secondary/80 hover:to-accent/80 text-foreground"
        >
          {isLoading ? 'Processing...' : 'Purchase Dataset'}
        </Button>
      </CardContent>
    </Card>
  )
}
