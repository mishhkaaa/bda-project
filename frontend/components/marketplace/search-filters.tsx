'use client'

import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu'
import { Search, Filter } from 'lucide-react'

const CATEGORIES = [
  'All Categories',
  'Healthcare',
  'Finance',
  'Retail',
  'Technology',
  'Transportation',
  'Energy',
  'Other',
]

interface SearchFiltersProps {
  onSearch?: (query: string) => void
  onCategoryChange?: (category: string) => void
  selectedCategory?: string
}

export function SearchFilters({ onSearch, onCategoryChange, selectedCategory }: SearchFiltersProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const handleSearch = (value: string) => {
    setSearchQuery(value)
    onSearch?.(value)
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-4 flex-col sm:flex-row">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search datasets..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-10 bg-input border-border/50 focus:border-accent/50"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className="gap-2 border-border/50 hover:border-accent/50"
            >
              <Filter className="w-4 h-4" />
              <span className="hidden sm:inline">
                {selectedCategory && selectedCategory !== 'All Categories' 
                  ? selectedCategory 
                  : 'Category'}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {CATEGORIES.map((category) => (
              <DropdownMenuItem
                key={category}
                onClick={() => onCategoryChange?.(category)}
                className={selectedCategory === category ? 'bg-accent/10' : ''}
              >
                {category}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
