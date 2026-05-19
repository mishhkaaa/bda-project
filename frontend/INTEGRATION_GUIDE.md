# Integration Guide - Connecting Backend & Smart Contracts

Complete guide to integrating the DataMarketplace frontend with your backend API and smart contracts.

## Backend API Integration

### 1. API Base Configuration

The frontend expects your API at the URL specified in `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

All requests are made through `lib/api-client.ts`:

```typescript
import { api } from '@/lib/api-client'

// Example usage
const datasets = await api.getDatasets({ category: 'Retail' })
const stats = await api.getGasStats()
```

### 2. Implementing API Endpoints

#### GET /api/datasets

Returns list of datasets with optional filtering.

**Query Parameters**:
- `search` (optional): Search by title/description
- `category` (optional): Filter by category
- `seller` (optional): Filter by seller address
- `active` (optional): Filter by active status

**Response**:
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Customer Purchase History Q4 2023",
    "description": "Anonymized customer transaction data from Q4 2023",
    "seller": "0x1234567890123456789012345678901234567890",
    "price_eth": 0.5,
    "purchase_count": 15,
    "category": "Retail",
    "ipfs_hash": "QmXxxx...",
    "tags": ["ecommerce", "sales", "anonymized"],
    "created_at": "2024-01-01T10:30:00Z",
    "active": true
  }
]
```

**Example Backend Code** (Node.js/Express):
```typescript
app.get('/api/datasets', async (req, res) => {
  const { search, category, seller, active } = req.query
  
  let query = db.collection('datasets')
  
  if (search) {
    query = query.where('title', '==', search)
  }
  if (category) {
    query = query.where('category', '==', category)
  }
  if (seller) {
    query = query.where('seller', '==', seller)
  }
  if (active !== undefined) {
    query = query.where('active', '==', active === 'true')
  }
  
  const datasets = await query.get()
  res.json(datasets.docs.map(doc => doc.data()))
})
```

#### POST /api/datasets

Create a new dataset listing (called after user signs transaction).

**Request Body**:
```json
{
  "title": "Customer Data",
  "description": "Sample description",
  "seller": "0xaddress...",
  "price_eth": 0.5,
  "category": "Retail",
  "ipfs_hash": "QmXxxx...",
  "tags": ["tag1", "tag2"],
  "tx_hash": "0xhash..."
}
```

**Response**:
```json
{
  "id": "uuid",
  "message": "Dataset created successfully"
}
```

#### GET /api/transactions/stats

Returns gas analytics data for dashboard.

**Response**:
```json
{
  "total_transactions": 150,
  "total_datasets": 25,
  "total_volume_eth": 12.5,
  "unique_sellers": 8,
  "unique_buyers": 15,
  "gas_by_action": {
    "list": {
      "count": 25,
      "total_gas": 3750000,
      "avg_gas": 150000
    },
    "purchase": {
      "count": 100,
      "total_gas": 10000000,
      "avg_gas": 100000
    },
    "withdraw": {
      "count": 20,
      "total_gas": 1500000,
      "avg_gas": 75000
    },
    "dispute": {
      "count": 5,
      "total_gas": 1000000,
      "avg_gas": 200000
    }
  },
  "daily_activity": [
    {
      "date": "2024-01-01",
      "transaction_count": 10,
      "total_gas": 1000000
    },
    {
      "date": "2024-01-02",
      "transaction_count": 15,
      "total_gas": 1500000
    }
  ]
}
```

#### GET /api/transactions

Returns paginated transaction history.

**Query Parameters**:
- `limit` (default: 20): Number of transactions to return
- `offset` (default: 0): Pagination offset
- `type` (optional): Filter by action type
- `address` (optional): Filter by sender/receiver address
- `dataset_id` (optional): Filter by dataset ID

**Response**:
```json
[
  {
    "tx_hash": "0x1234567890abcdef...",
    "sender": "0xaddress...",
    "action_type": "purchase",
    "dataset_id": "uuid",
    "gas_used": 100000,
    "gas_price": "20000000000",
    "cost_eth": 0.002,
    "timestamp": "1704067200",
    "block_number": 18000000,
    "status": "success"
  }
]
```

### 3. CORS Configuration

The frontend makes cross-origin requests from localhost:3000. Configure CORS:

```typescript
// Express
const cors = require('cors')
app.use(cors({
  origin: ['http://localhost:3000', 'https://yourdomain.com'],
  credentials: true
}))

// FastAPI
from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(
  CORSMiddleware,
  allow_origins=['http://localhost:3000', 'https://yourdomain.com'],
  allow_credentials=True,
  allow_methods=['*'],
  allow_headers=['*'],
)
```

## Smart Contract Integration

### 1. Marketplace Contract Setup

The frontend uses ethers.js v6 to interact with smart contracts. Set up your contract address:

**File**: `lib/constants.ts`

```typescript
export const CONTRACT_ADDRESSES = {
  MARKETPLACE: {
    [CHAINS.ETHEREUM]: '0x1234567890123456789012345678901234567890',
    [CHAINS.SEPOLIA]: '0x0987654321098765432109876543210987654321',
  },
}
```

### 2. Contract ABI

Update the contract ABI in `lib/web3-utils.ts`:

```typescript
export function getContractABI(contractType: 'marketplace' | 'dataset') {
  if (contractType === 'marketplace') {
    return [
      'function purchase(uint256 datasetId) payable returns (bool)',
      'function list(string memory ipfsHash, uint256 price, string memory category) returns (uint256)',
      'function withdraw() returns (bool)',
      'function dispute(uint256 datasetId) returns (bool)',
      'event DatasetListed(uint256 indexed datasetId, address indexed seller, uint256 price)',
      'event DatasetPurchased(uint256 indexed datasetId, address indexed buyer)',
      'event DatasetDisputed(uint256 indexed datasetId, address indexed buyer)',
    ]
  }
  return []
}
```

### 3. Transaction Handling Example

**Implement in marketplace component**:

```typescript
import { BrowserProvider, Contract } from 'ethers'
import { api } from '@/lib/api-client'
import { CONTRACT_ADDRESSES, CHAINS } from '@/lib/constants'

async function handleDatasetPurchase(dataset: Dataset) {
  const provider = new BrowserProvider(window.ethereum)
  const signer = await provider.getSigner()
  
  // Get contract instance
  const contractAddress = CONTRACT_ADDRESSES.MARKETPLACE[CHAINS.ETHEREUM]
  const contract = new Contract(contractAddress, ABI, signer)
  
  // Call purchase function
  const tx = await contract.purchase(dataset.id, {
    value: ethers.parseEther(dataset.price_eth.toString())
  })
  
  // Wait for confirmation
  const receipt = await tx.wait()
  
  // Log transaction to backend
  await api.logTransaction({
    tx_hash: receipt.hash,
    sender: signer.address,
    action_type: 'purchase',
    dataset_id: dataset.id,
    gas_used: receipt.gasUsed.toString(),
    gas_price: receipt.gasPrice.toString(),
    cost_eth: ethers.formatEther(
      receipt.gasUsed * receipt.gasPrice
    ),
    timestamp: Math.floor(Date.now() / 1000).toString(),
  })
  
  // Update dataset purchase count
  await api.updateDataset(dataset.id, {
    purchase_count: dataset.purchase_count + 1
  })
}
```

### 4. Transaction Receipt Parsing

Extract relevant data from transaction receipt:

```typescript
import { TransactionReceipt } from 'ethers'
import { api } from '@/lib/api-client'

async function logTransactionToBackend(
  receipt: TransactionReceipt,
  actionType: string,
  datasetId?: string
) {
  if (!receipt) {
    throw new Error('Transaction failed')
  }

  const gasUsed = receipt.gasUsed
  const gasPrice = receipt.gasPrice
  const txCost = gasUsed * gasPrice
  
  await api.logTransaction({
    tx_hash: receipt.hash,
    sender: receipt.from,
    action_type: actionType,
    dataset_id: datasetId,
    gas_used: gasUsed.toString(),
    gas_price: gasPrice.toString(),
    cost_eth: ethers.formatEther(txCost),
    timestamp: Math.floor(Date.now() / 1000).toString(),
    block_number: receipt.blockNumber,
    status: receipt.status === 1 ? 'success' : 'failed',
  })
}
```

## Database Schema Reference

### Datasets Collection/Table

```sql
CREATE TABLE datasets (
  id UUID PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  seller VARCHAR(42) NOT NULL,
  price_eth DECIMAL(20, 18),
  purchase_count INT DEFAULT 0,
  category VARCHAR(100),
  ipfs_hash VARCHAR(255),
  tags TEXT[], -- JSON array or JSON column
  created_at TIMESTAMP,
  active BOOLEAN DEFAULT true,
  INDEX(seller),
  INDEX(category),
  INDEX(active)
);
```

### Transactions Collection/Table

```sql
CREATE TABLE transactions (
  tx_hash VARCHAR(66) PRIMARY KEY,
  sender VARCHAR(42) NOT NULL,
  action_type VARCHAR(50),
  dataset_id UUID,
  gas_used BIGINT,
  gas_price BIGINT,
  cost_eth DECIMAL(20, 18),
  timestamp BIGINT,
  block_number BIGINT,
  status VARCHAR(20),
  INDEX(sender),
  INDEX(action_type),
  INDEX(dataset_id),
  INDEX(timestamp)
);
```

## Testing Integration

### 1. Test with Mock Data

Create sample datasets and transactions:

```bash
curl -X POST http://localhost:5000/api/datasets \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Dataset",
    "description": "Test description",
    "seller": "0x1234567890123456789012345678901234567890",
    "price_eth": 0.5,
    "category": "Test",
    "purchase_count": 0
  }'
```

### 2. Verify API Responses

Check that all endpoints return data in expected format:

```bash
# Test datasets endpoint
curl http://localhost:5000/api/datasets

# Test stats endpoint
curl http://localhost:5000/api/transactions/stats

# Test transactions endpoint
curl http://localhost:5000/api/transactions?limit=10
```

### 3. Debug with Browser DevTools

1. Open DevTools (F12) → Network tab
2. Make requests through frontend
3. Inspect API responses
4. Check Console for errors

## Environment Configuration for Deployment

### Production Setup

Create `.env.production` with your production API:

```env
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
```

### Vercel Deployment

Add environment variables in Vercel dashboard:
1. Go to Project Settings → Environment Variables
2. Add `NEXT_PUBLIC_API_URL` with production API URL
3. Redeploy

## Error Handling Best Practices

The frontend includes error handling. Ensure your backend:

1. **Returns proper HTTP status codes**:
   - 200: Success
   - 400: Bad request
   - 401: Unauthorized
   - 404: Not found
   - 500: Server error

2. **Returns JSON error responses**:
   ```json
   {
     "error": "Dataset not found",
     "code": 404
   }
   ```

3. **Validates all inputs**:
   - Address format
   - Price values
   - Dataset IDs
   - Query parameters

## Common Integration Issues

### Issue: "Failed to fetch datasets"

**Solution**:
1. Verify `NEXT_PUBLIC_API_URL` is correct
2. Check API is running on the specified port
3. Check CORS headers are properly configured
4. Review browser console for specific error

### Issue: "Invalid contract address"

**Solution**:
1. Verify contract address in `lib/constants.ts`
2. Ensure address matches deployed contract
3. Check network/chain ID is correct

### Issue: Transaction fails silently

**Solution**:
1. Check MetaMask gas settings
2. Verify account has sufficient balance
3. Check contract allows transaction
4. Review transaction parameters
5. Check DevTools Console for errors

## Monitoring & Logging

Add logging to track integration issues:

```typescript
// In api-client.ts
export async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  console.log('[API] Calling:', endpoint, options)
  
  try {
    const response = await fetch(url, { ...options })
    if (!response.ok) {
      console.error('[API] Error:', response.status, response.statusText)
    }
    return response.json()
  } catch (error) {
    console.error('[API] Network error:', error)
    throw error
  }
}
```

## Performance Considerations

1. **API Response Times**: Aim for < 200ms
2. **Pagination**: Use limit/offset for large datasets
3. **Caching**: Implement cache headers for static data
4. **Rate Limiting**: Protect endpoints from abuse
5. **Database Indexes**: Add indexes on common filter fields

## Security Best Practices

1. **Validate all inputs** on backend
2. **Use HTTPS** in production
3. **Implement authentication** if needed
4. **Sanitize database inputs** (SQL injection prevention)
5. **Rate limit endpoints** to prevent abuse
6. **Verify Ethereum addresses** are valid format
7. **Use environment variables** for secrets

---

For complete setup instructions, see `SETUP.md` and `README.md`.
