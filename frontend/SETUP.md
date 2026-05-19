# DataMarketplace Frontend - Setup Guide

Quick start guide to get the DataMarketplace frontend running locally.

## Prerequisites

- Node.js 18+ and npm/pnpm
- MetaMask browser extension installed
- A running DataMarketplace API backend (default: http://localhost:5000)

## Installation Steps

### 1. Clone and Install

```bash
# Install dependencies
pnpm install
# or npm install
```

### 2. Configure Environment Variables

Create `.env.local` in the project root:

```bash
cp .env.example .env.local
```

Edit `.env.local` with your configuration:

```env
# API Backend URL (update if running on different port)
NEXT_PUBLIC_API_URL=http://localhost:5000
```

### 3. Run Development Server

```bash
pnpm dev
# or npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

## Quick Test

### 1. Connect MetaMask

- Click "Connect Wallet" in top right
- Select your MetaMask account
- Approve the connection

### 2. View Marketplace

Navigate to the Marketplace page to see available datasets. The page will fetch data from your API backend.

### 3. Check Gas Analytics

Go to "Gas Analytics" to view:
- Real-time statistics (transaction count, volume, etc.)
- Gas usage by action type (bar chart)
- Daily activity trends (line chart)
- Recent transaction history (table)

## Backend API Setup

The frontend expects these API endpoints to be available:

### Endpoints Used

**Datasets**
```
GET /api/datasets?search=<query>&category=<category>
GET /api/datasets/:id
POST /api/datasets
PATCH /api/datasets/:id
```

**Transactions**
```
GET /api/transactions?limit=<limit>&type=<type>
GET /api/transactions/:txHash
POST /api/transactions
GET /api/transactions/stats
```

### Sample Data Structure

**Dataset Object**
```json
{
  "id": "uuid",
  "title": "Customer Data",
  "description": "Anonymized customer purchase history",
  "seller": "0x1234...",
  "price_eth": 0.5,
  "purchase_count": 10,
  "category": "Retail",
  "tags": ["commerce", "customer"],
  "created_at": "2024-01-01T00:00:00Z"
}
```

**Transaction Object**
```json
{
  "tx_hash": "0xabcd...",
  "sender": "0x1234...",
  "action_type": "purchase",
  "dataset_id": "uuid",
  "gas_used": 100000,
  "gas_price": "20000000000",
  "cost_eth": 0.002,
  "timestamp": "1704067200"
}
```

**Gas Stats Object**
```json
{
  "total_transactions": 150,
  "total_datasets": 25,
  "total_volume_eth": 12.5,
  "unique_sellers": 8,
  "unique_buyers": 15,
  "gas_by_action": {
    "list": {"count": 25, "total_gas": 3750000, "avg_gas": 150000},
    "purchase": {"count": 100, "total_gas": 10000000, "avg_gas": 100000}
  },
  "daily_activity": [
    {"date": "2024-01-01", "transaction_count": 10, "total_gas": 1000000}
  ]
}
```

## Network Configuration

### Ethereum Mainnet
- Chain ID: 1
- RPC: https://eth.llamarpc.com

### Sepolia Testnet (Recommended for Development)
- Chain ID: 11155111
- RPC: https://rpc.sepolia.org
- Faucet: https://sepoliafaucet.com

## Common Issues & Solutions

### MetaMask Not Connecting

**Problem**: "Please install MetaMask" error appears

**Solution**:
1. Install MetaMask from https://metamask.io
2. Refresh the page
3. Check browser console for errors

### API Connection Error

**Problem**: "Failed to fetch datasets" appears

**Solution**:
1. Verify `NEXT_PUBLIC_API_URL` in `.env.local` is correct
2. Check backend API is running on the specified port
3. Check CORS settings on backend (should allow localhost:3000)
4. Open DevTools Network tab to see failed requests

### Charts Not Displaying

**Problem**: Empty chart sections on Gas Dashboard

**Solution**:
1. Check API returns correct data structure
2. Verify gas stats endpoint returns the daily_activity array
3. Check browser console for JavaScript errors
4. Ensure Recharts library is properly installed

### Transaction Signing Fails

**Problem**: MetaMask doesn't prompt to sign

**Solution**:
1. Ensure wallet is connected
2. Check MetaMask is unlocked
3. Review backend contract address configuration
4. Check transaction parameters are correct

## Development Workflow

### Hot Module Replacement (HMR)

Changes to source files are automatically reflected in the browser without page reload.

### Build for Production

```bash
pnpm build
pnpm start
```

### Linting & Formatting

```bash
# Run TypeScript checks
pnpm tsc --noEmit

# Format code
pnpm prettier --write .
```

## Project Customization

### Change Color Scheme

Edit `/app/globals.css` to modify design tokens:

```css
.dark {
  --primary: oklch(0.6 0.16 280);  /* Change primary color */
  --secondary: oklch(0.5 0.18 50); /* Change secondary */
  /* ... other colors ... */
}
```

### Add New Dataset Fields

1. Update type in `lib/types.ts`
2. Update `DatasetCard` component to display field
3. Update API client if field affects API calls

### Customize Navigation

Edit `components/layout/navbar.tsx` to:
- Add more navigation links
- Change logo/branding
- Modify wallet display

## Next Steps

1. **Set up backend API** - Ensure API is running and accessible
2. **Test MetaMask connection** - Verify wallet integration works
3. **Create test datasets** - Use API to create sample data
4. **Deploy frontend** - Deploy to Vercel or your hosting provider

## Deployment

### Deploy to Vercel

```bash
vercel
```

1. Connect your GitHub repository
2. Set environment variables in Vercel dashboard
3. Deploy

### Deploy to Other Platforms

The frontend is a standard Next.js application and can be deployed to:
- Netlify
- AWS Amplify
- GitHub Pages (static export)
- Docker containers
- Your own server

## Support & Documentation

- Full documentation: See [README.md](./README.md)
- API specification: Check backend repository
- Web3 docs: https://docs.ethers.org/v6/
- Next.js docs: https://nextjs.org/docs
- Tailwind CSS: https://tailwindcss.com/docs
- shadcn/ui: https://ui.shadcn.com

## License

MIT
