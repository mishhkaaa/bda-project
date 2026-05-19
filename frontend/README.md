# DataMarketplace Frontend

Professional Web3 data marketplace frontend built with Next.js, featuring real-time gas analytics and decentralized dataset trading.

## Features

- **MetaMask Integration**: Seamless wallet connection using ethers.js v6
- **Dataset Marketplace**: Browse, search, filter, and purchase datasets
- **Gas Analytics Dashboard**: Real-time insights into gas usage by action type and daily trends
- **Professional Design**: Dark theme with smooth gradients, teal/cyan accents, and gold highlights
- **Responsive Layout**: Mobile-first design that scales beautifully to desktop
- **Real-time Data**: Auto-refreshing charts and statistics

## Tech Stack

- **Frontend Framework**: Next.js 15 with App Router
- **Styling**: Tailwind CSS with custom dark theme
- **UI Components**: shadcn/ui
- **Web3**: ethers.js v6 for MetaMask integration
- **Charts**: Recharts for gas analytics visualizations
- **State Management**: React Context API + custom hooks
- **Forms**: React Hook Form (via components)

## Project Structure

```
app/
├── (dashboard)/              # Dashboard layout
│   ├── layout.tsx
│   ├── page.tsx             # Marketplace page
│   └── gas-dashboard/
│       └── page.tsx         # Gas analytics page
├── layout.tsx               # Root layout with Web3Provider
├── page.tsx                 # Landing page
└── globals.css              # Design tokens & styles

components/
├── web3/
│   └── wallet-connect.tsx   # MetaMask connection button
├── marketplace/
│   ├── dataset-card.tsx     # Dataset listing card
│   ├── dataset-grid.tsx     # Grid layout
│   └── search-filters.tsx   # Search & filter controls
├── dashboard/
│   ├── stat-cards.tsx       # Summary statistics
│   ├── gas-chart.tsx        # Gas by action bar chart
│   ├── activity-chart.tsx   # Daily activity line chart
│   └── transaction-table.tsx # Transaction history table
├── layout/
│   └── navbar.tsx           # Top navigation
└── ui/                      # shadcn/ui components

lib/
├── types.ts                 # TypeScript interfaces
├── api-client.ts            # Fetch wrapper for API calls
├── format.ts                # Utility formatting functions
└── web3.ts                  # ethers.js setup (optional)

hooks/
├── useDatasets.ts           # Fetch datasets
├── useTransactions.ts       # Fetch transaction history
└── useGasStats.ts           # Fetch gas analytics

context/
└── web3-context.tsx         # Global Web3 state management
```

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
# or
pnpm install
```

### 2. Configure Environment

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Replace with your actual API endpoint.

### 3. Install MetaMask

Make sure MetaMask browser extension is installed: https://metamask.io

### 4. Run Development Server

```bash
npm run dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### Connecting Wallet

1. Click "Connect Wallet" in the top right
2. MetaMask will prompt you to connect
3. Select your account and confirm

### Browsing Datasets

- Navigate to the Marketplace page
- Use search to find datasets by title
- Filter by category using the dropdown
- Click "Purchase Dataset" to initiate a transaction

### Listing Datasets

1. Connect your wallet
2. Click "List New Dataset"
3. Fill in dataset details (title, description, price, category)
4. Confirm the transaction in MetaMask

### Viewing Gas Analytics

- Navigate to "Gas Analytics" in the top navigation
- View real-time statistics for transactions, volume, and network activity
- Charts show gas usage by action type and daily trends
- Transaction table displays recent activity with Etherscan links

## API Integration

The frontend expects a backend API at `NEXT_PUBLIC_API_URL` with the following endpoints:

### Datasets
- `GET /api/datasets` - List all datasets
- `GET /api/datasets/:id` - Get dataset details
- `POST /api/datasets` - Create new dataset
- `PATCH /api/datasets/:id` - Update dataset

### Transactions
- `GET /api/transactions` - List transactions
- `GET /api/transactions/:txHash` - Get transaction details
- `POST /api/transactions` - Log new transaction
- `GET /api/transactions/stats` - Get gas statistics

## Design System

The application uses a professional dark theme with:

- **Primary Color**: Teal/Cyan (#06B6D4) - Action buttons, accents
- **Secondary Color**: Gold (#F59E0B) - Highlights, secondary actions
- **Background**: Deep Navy (#0F172A) - Base dark background
- **Cards**: Slightly lighter navy (#111827, #1F2937) - Layered depth
- **Text**: Clean white on dark - High contrast

## Web3 Integration

### MetaMask Connection Flow

```typescript
import { useWeb3 } from '@/context/web3-context'

export function MyComponent() {
  const { account, connected, connect, disconnect } = useWeb3()

  return (
    <button onClick={connected ? disconnect : connect}>
      {connected ? `Connected: ${account}` : 'Connect Wallet'}
    </button>
  )
}
```

### Signing Transactions

Uses ethers.js v6 for transaction signing:

```typescript
import { BrowserProvider } from 'ethers'

const provider = new BrowserProvider(window.ethereum)
const signer = await provider.getSigner()
// Sign and send transactions
```

## Performance Optimizations

- **Image Optimization**: Next.js Image component usage
- **Code Splitting**: Dynamic imports for routes
- **API Caching**: React hooks manage data fetching with built-in caching
- **CSS-in-JS**: Tailwind CSS for optimized styling
- **Auto-refresh**: Charts and stats update every 30 seconds

## Browser Support

- Chrome/Chromium (latest)
- Firefox (latest)
- Safari (latest)
- Requires MetaMask or compatible Web3 wallet

## Development Tips

### Adding New Components

Place new UI components in `components/` with appropriate subdirectories:
- `web3/` - Web3-related components
- `marketplace/` - Marketplace-specific
- `dashboard/` - Analytics dashboard
- `layout/` - Layout wrappers
- `ui/` - Reusable UI elements

### Creating New Hooks

Data-fetching hooks go in `hooks/` and should follow this pattern:

```typescript
export function useYourData(params?: Record<string, string>) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Fetch logic
  }, [params])

  return { data, loading, error }
}
```

### Styling Components

Use Tailwind CSS classes with design tokens:

```tsx
<div className="bg-background text-foreground border-border">
  <button className="bg-accent text-accent-foreground hover:from-accent/80">
    Action
  </button>
</div>
```

## Troubleshooting

### MetaMask Not Connecting
- Ensure MetaMask extension is installed and enabled
- Check browser console for error messages
- Try refreshing the page

### API Errors
- Verify `NEXT_PUBLIC_API_URL` is correct in `.env.local`
- Check API backend is running on the specified port
- Review network tab in browser DevTools

### Charts Not Displaying
- Ensure Recharts library is properly installed
- Check browser console for rendering errors
- Verify API is returning correct data format

## Future Enhancements

- Advanced filtering with multiple criteria
- Dataset reviews and ratings system
- Automated dispute resolution
- Multi-chain support (Polygon, Arbitrum, etc.)
- IPFS integration for dataset hosting
- Mobile app with WalletConnect
- Advanced analytics with custom date ranges
- API key management for programmatic access

## License

MIT

## Support

For issues and feature requests, please check the project documentation or contact support.
