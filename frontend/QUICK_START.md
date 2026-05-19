# DataMarketplace - Quick Start Reference

Get the frontend running in 5 minutes.

## 1️⃣ Install & Setup

```bash
# Install dependencies
pnpm install

# Create environment file
echo "NEXT_PUBLIC_API_URL=http://localhost:5000" > .env.local

# Start development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000)

## 2️⃣ Connect MetaMask

1. Click **"Connect Wallet"** (top right)
2. Select your MetaMask account
3. Approve the connection

## 3️⃣ Explore Features

### Marketplace
- **URL**: [http://localhost:3000](http://localhost:3000)
- Search datasets by title
- Filter by category
- View dataset details and purchase count
- Click "Purchase Dataset" to initiate transaction

### Gas Analytics
- **URL**: [http://localhost:3000/gas-dashboard](http://localhost:3000/gas-dashboard)
- View real-time statistics (transactions, volume, sellers, buyers)
- Gas usage by action type (bar chart)
- Daily activity trends (line chart)
- Recent transaction history (table with Etherscan links)
- Auto-refresh every 30 seconds

## 📋 API Requirements

Your backend should provide these endpoints:

### GET /api/datasets
Returns array of Dataset objects
```json
[
  {
    "id": "uuid",
    "title": "Dataset Name",
    "description": "Description",
    "seller": "0xaddress...",
    "price_eth": 0.5,
    "purchase_count": 10,
    "category": "Retail",
    "tags": ["tag1", "tag2"]
  }
]
```

### GET /api/transactions/stats
Returns GasStats object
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

### GET /api/transactions
Returns array of Transaction objects
```json
[
  {
    "tx_hash": "0xhash...",
    "sender": "0xaddress...",
    "action_type": "purchase",
    "dataset_id": "uuid",
    "gas_used": 100000,
    "gas_price": "20000000000",
    "cost_eth": 0.002,
    "timestamp": "1704067200"
  }
]
```

## 🔑 Key Files

| File | Purpose |
|------|---------|
| `context/web3-context.tsx` | MetaMask connection & wallet state |
| `hooks/useDatasets.ts` | Fetch datasets from API |
| `hooks/useGasStats.ts` | Fetch gas statistics |
| `hooks/useTransactions.ts` | Fetch transaction history |
| `components/marketplace/` | Dataset browsing components |
| `components/dashboard/` | Gas analytics components |
| `lib/api-client.ts` | API fetch wrapper |
| `lib/types.ts` | TypeScript interfaces |
| `lib/format.ts` | Formatting utilities |

## 🎨 Design System

**Colors**:
- Primary: `--primary` (Teal/Cyan)
- Secondary: `--secondary` (Gold)
- Background: `--background` (Deep Navy)
- Accent: `--accent` (Teal)

**Tokens** in `/app/globals.css`:
```css
--primary: oklch(0.6 0.16 280);
--secondary: oklch(0.5 0.18 50);
--accent: oklch(0.65 0.15 250);
--background: oklch(0.09 0 0);
```

## 🔧 Customize

### Change API URL
Edit `.env.local`:
```env
NEXT_PUBLIC_API_URL=https://your-api.com
```

### Add Navigation Links
Edit `components/layout/navbar.tsx` - add to the navigation div

### Modify Colors
Edit `app/globals.css` `.dark` section and update oklch values

### Add New Pages
Create new files under `app/(dashboard)/[page]/page.tsx`

## 🚀 Build & Deploy

### Build for Production
```bash
pnpm build
pnpm start
```

### Deploy to Vercel
```bash
vercel
```

Set environment variables in Vercel dashboard:
- `NEXT_PUBLIC_API_URL`: Your production API URL

## 🐛 Troubleshooting

| Issue | Solution |
|-------|----------|
| MetaMask not connecting | Install/reload MetaMask extension |
| API errors | Check `.env.local` has correct URL, verify API is running |
| Charts empty | Verify API returns correct data structure |
| Slow page load | Check API response time, use DevTools Performance tab |

## 📚 Resources

- Full docs: See `README.md`
- Setup guide: See `SETUP.md`
- API docs: Check your backend documentation
- Web3: https://docs.ethers.org/v6/
- Next.js: https://nextjs.org/docs
- Tailwind: https://tailwindcss.com

## 💡 Pro Tips

1. **Test Mode**: Can test without real transactions using MetaMask's test networks
2. **DevTools**: Use browser DevTools Network tab to debug API calls
3. **Hot Reload**: Changes are auto-reflected in browser during development
4. **MetaMask Switching**: Switch accounts/networks to see context updates
5. **Error Logs**: Check browser console for detailed error messages

## 📞 Support

- Check `README.md` for full documentation
- Review `SETUP.md` for detailed setup instructions
- Check browser console for error messages
- Verify backend API is responding with correct format

---

**Happy Trading! 🚀**
