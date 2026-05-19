# DataMarketplace — Decentralized Data Marketplace

> **Academic Project** based on the research paper  
> *"Decentralized Data Marketplace using Smart Contracts"*

A trustless peer-to-peer marketplace where sellers list datasets stored on IPFS, buyers pay in ETH, and every transaction is enforced by a smart contract — no central authority, no intermediary holds the money.

---

## Table of Contents

1. [What Problem This Solves](#1-what-problem-this-solves)
2. [System Overview](#2-system-overview)
3. [Architecture Diagram](#3-architecture-diagram)
4. [Tech Stack](#4-tech-stack)
5. [Component Deep-Dive](#5-component-deep-dive)
6. [Process Flows](#6-process-flows)
7. [Smart Contract Logic](#7-smart-contract-logic)
8. [Gas Analytics Dashboard](#8-gas-analytics-dashboard)
9. [Database Schema](#9-database-schema)
10. [API Reference](#10-api-reference)
11. [Running the Project](#11-running-the-project)

---

## 1. What Problem This Solves

Traditional data marketplaces have three fundamental trust problems:

| Problem | Example | How this project solves it |
|---|---|---|
| **Who holds the money?** | Buyer pays platform; platform pays seller (maybe) | Smart contract holds ETH in escrow — no human intermediary |
| **Did the seller deliver?** | Platform says "yes", no proof | IPFS hash is on-chain; anyone can verify the file |
| **Can the platform cheat?** | Platform can withhold payment or alter records | Contract code is immutable and publicly auditable |

---

## 2. System Overview

The system has four distinct layers that never overlap in responsibility:

```
┌─────────────────────────────────────────────────────────┐
│                    BROWSER (User)                        │
│   Next.js UI  ←→  MetaMask  ←→  Ethereum Network        │
└─────────────────────┬───────────────────────────────────┘
                      │ REST API calls (metadata only)
┌─────────────────────▼───────────────────────────────────┐
│              Flask Backend (Python)                      │
│        Stores metadata + transaction logs               │
└─────────────────────┬───────────────────────────────────┘
                      │
┌─────────────────────▼───────────────────────────────────┐
│              MongoDB Atlas (Cloud DB)                    │
│        datasets collection + transactions collection    │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│         Ethereum Blockchain (Hardhat Localhost)          │
│    DataMarketplace.sol — escrow + ownership logic       │
└─────────────────────────────────────────────────────────┘
```

**Key design principle:** Money and ownership live entirely on the blockchain. The Flask backend and MongoDB only store display metadata (titles, descriptions, gas stats). If the backend goes down, all funds and ownership records are safe on-chain.

---

## 3. Architecture Diagram

```
                        ┌──────────────┐
                        │   MetaMask   │  ← User's wallet
                        │  (Browser    │     Signs transactions
                        │   Extension) │     Never shares private key
                        └──────┬───────┘
                               │ window.ethereum (JSON-RPC)
                        ┌──────▼───────┐
                        │  Next.js 16  │  ← React UI
                        │  (Port 3000) │     ethers.js v6
                        │              │     Reads chain state
                        └──┬───────┬───┘     Sends TXs via MetaMask
                           │       │
          REST API calls   │       │   Contract calls
          (metadata)       │       │   (ETH moves here)
                    ┌──────▼──┐  ┌─▼──────────────────┐
                    │  Flask  │  │  Hardhat Node       │
                    │  :5000  │  │  :8545              │
                    │ (Python)│  │                     │
                    └──┬──────┘  │  DataMarketplace    │
                       │         │  .sol               │
              ┌────────▼──────┐  │  (Deployed at       │
              │ MongoDB Atlas │  │   0x5FbDB231...)    │
              │               │  │                     │
              │ datasets      │  │  On-chain state:    │
              │ transactions  │  │  - Escrow balances  │
              └───────────────┘  │  - Dataset records  │
                                 │  - Purchase history │
                                 └─────────────────────┘
```

---

## 4. Tech Stack

| Layer | Technology | Why |
|---|---|---|
| **Smart Contract** | Solidity 0.8.20 | Industry-standard EVM language |
| **Local Blockchain** | Hardhat | Fast local Ethereum node for development |
| **Wallet / Signer** | MetaMask | Most widely used browser wallet; mandatory for all TXs |
| **Contract Interface** | ethers.js v6 | Connects JavaScript to Ethereum; `BrowserProvider` wraps MetaMask |
| **Frontend** | Next.js 16 + React 18 | App Router, TypeScript, fast rendering |
| **Styling** | Tailwind CSS + shadcn/ui | Pre-built accessible components |
| **Charts** | Chart.js + react-chartjs-2 | Gas usage visualizations |
| **Backend** | Python 3.12 + Flask | REST API for metadata and analytics |
| **Database** | MongoDB Atlas | Cloud NoSQL; flexible schema for varied dataset metadata |
| **Blockchain DB driver** | PyMongo | Official MongoDB Python driver |

---

## 5. Component Deep-Dive

### 5.1 Smart Contract (`DataMarketplace.sol`)

The contract is the only source of truth for money and ownership. It has five public functions:

```
listDataset()      → Creates a dataset listing on-chain
purchaseDataset()  → Moves ETH into escrow, grants access
withdrawFunds()    → Seller claims their accumulated ETH
raiseDispute()     → Buyer flags a purchase as problematic
resolveDispute()   → Contract owner rules in buyer/seller's favor
```

**Escrow mechanism:**

```
Buyer sends 0.05 ETH
        │
        ▼
Contract holds it in sellerBalance[seller_address]
        │
        ├── No dispute raised → Seller calls withdrawFunds() → ETH moves to seller
        │
        └── Dispute raised → Owner calls resolveDispute()
                                    │
                                    ├── refundBuyer=true  → ETH returns to buyer
                                    └── refundBuyer=false → ETH stays with seller
```

The contract emits events for every action (`DatasetListed`, `DatasetPurchased`, `FundsWithdrawn`, `DisputeRaised`, `DisputeResolved`). The frontend listens to these events to extract on-chain IDs and confirm transactions.

### 5.2 MetaMask Integration

MetaMask is a browser extension that acts as a secure key vault. The application **never touches private keys** — it only sends unsigned transaction requests to MetaMask, which asks the user to approve or reject.

```
Frontend wants to buy dataset #3 for 0.05 ETH
        │
        ▼
ethers.js creates a transaction object
  { to: contract_address, value: 0.05 ETH, data: encoded_function_call }
        │
        ▼
MetaMask receives it → shows popup to user
  "DataMarketplace wants to send 0.05 ETH. Confirm?"
        │
        ├── User clicks CONFIRM → MetaMask signs → TX broadcast to Hardhat
        │
        └── User clicks REJECT → Error returned to frontend → nothing happens
```

### 5.3 Flask Backend

The Flask backend is a pure metadata server. It stores:
- Dataset titles, descriptions, IPFS hashes, categories (searchable/displayable)
- Transaction logs (gas used, cost, timestamp) for the analytics dashboard

It does **not** handle money, does **not** store private keys, and does **not** interact with the blockchain. If it went offline permanently, all funds would still be accessible directly via the contract.

**Why Python/Flask and not Node.js?**  
Flask integrates more naturally with Python's data science ecosystem (pandas, NumPy) if analytics are ever extended. PyMongo is also the most mature MongoDB driver. For this project, the API simplicity makes Flask the right choice.

### 5.4 MongoDB Collections

**`datasets`** — one document per listed dataset  
Stores everything the UI needs to display a marketplace card: title, description, price in ETH (string), IPFS hash, seller address, tags, category, purchase count.

**`transactions`** — one document per on-chain transaction  
Stores the gas analytics data: gas used, gas price in Gwei, total cost in ETH, block number, timestamp, transaction type. This powers the Gas Dashboard charts.

### 5.5 Next.js Frontend

Three main pages:

| Page | URL | Purpose |
|---|---|---|
| Landing | `/` | Hero page, wallet connect prompt |
| Marketplace | `/marketplace` | Dataset grid, buy/list dialogs |
| Transactions | `/transactions` | Full TX history, withdraw button |
| Gas Analytics | `/gas-dashboard` | Charts and stat cards |

Key React hooks:
- `useWeb3` — MetaMask connection state (connected, account, chainId)
- `useMarketplace` — All contract TX calls (list, purchase, withdraw, dispute)
- `useDatasets` — Fetches dataset list from Flask API
- `useTransactions` — Fetches transaction logs from Flask API
- `useGasStats` — Fetches aggregated stats for the dashboard

---

## 6. Process Flows

### 6.1 Seller Lists a Dataset

```
Seller fills form (title, description, IPFS hash, price)
        │
        ▼
Frontend calls contract.listDataset(title, ipfsHash, priceInWei)
        │
        ▼
MetaMask popup → "Confirm transaction? Gas ≈ 0.0002 ETH"
        │
        ├── REJECTED → nothing changes
        │
        └── CONFIRMED → transaction mined on Hardhat
                │
                ├── Contract emits DatasetListed(datasetId=7, seller, ...)
                │
                ├── Frontend reads datasetId from event
                │
                ├── POST /api/datasets → Flask saves metadata to MongoDB
                │
                └── POST /api/transactions → Flask saves gas log to MongoDB
                        │
                        ▼
                Green receipt banner appears:
                "List Dataset — Confirmed | TX: 0x19638... | Gas: 231,346"
```

### 6.2 Buyer Purchases a Dataset

```
Buyer browses marketplace → clicks "Purchase Dataset"
        │
        ▼
Frontend calls contract.getDataset(datasetId)
   → reads EXACT price in wei from chain (avoids float mismatch)
        │
        ▼
Frontend calls contract.purchaseDataset(datasetId, { value: exactPriceWei })
        │
        ▼
MetaMask popup → "Send 0.05 ETH to DataMarketplace contract?"
        │
        ├── REJECTED → nothing
        │
        └── CONFIRMED → ETH moves into contract escrow
                │
                ├── sellerBalance[seller] += 0.05 ETH (on-chain)
                ├── hasPurchased[buyer][datasetId] = true (on-chain)
                │
                └── POST /api/transactions → gas log saved
                        │
                        ▼
                Receipt banner shown to buyer
```

### 6.3 Seller Withdraws Funds

```
Seller goes to /transactions page → clicks "Withdraw Funds"
        │
        ▼
Frontend calls contract.withdrawFunds()
        │
        ▼
MetaMask popup → "Confirm transaction?"
        │
        └── CONFIRMED → contract sends sellerBalance[seller] ETH to seller's wallet
                        sellerBalance[seller] = 0
                        FundsWithdrawn event emitted
```

### 6.4 Buyer Raises a Dispute

```
Buyer (who made a purchase) calls contract.raiseDispute(purchaseId)
        │
        └── purchase.disputed = true (on-chain)
                │
                └── Contract owner calls resolveDispute(purchaseId, refundBuyer)
                        │
                        ├── refundBuyer=true  → ETH sent back to buyer's wallet
                        └── refundBuyer=false → ETH stays in seller's escrow
```

---

## 7. Smart Contract Logic

### Storage Layout

```
datasets mapping:
  datasetId → { id, seller, title, ipfsHash, price, isActive, purchaseCount }

purchases mapping:
  purchaseId → { buyer, datasetId, amount, disputed, resolved }

sellerBalance mapping:
  sellerAddress → uint256 (wei claimable)

hasPurchased mapping:
  buyerAddress → datasetId → bool
```

### Key Guards (require statements)

| Function | What it checks |
|---|---|
| `listDataset` | Title not empty, price > 0, IPFS hash present |
| `purchaseDataset` | Dataset active, exact ETH sent, not own dataset, not already purchased |
| `withdrawFunds` | Caller has balance > 0 |
| `raiseDispute` | Caller is the buyer, not already disputed |
| `resolveDispute` | Caller is contract owner, dispute exists, not already resolved |

### Why Exact ETH Match?

The contract uses `msg.value == dataset.price` (not `>=`). This prevents buyers from overpaying and accidentally gifting extra ETH. The frontend reads the price in wei directly from the chain before sending, guaranteeing an exact match.

---

## 8. Gas Analytics Dashboard

Every transaction is logged to MongoDB with its gas usage. The dashboard visualizes this data:

### Bar Chart — Gas by Action Type

Shows average and total gas consumed per transaction type. Expected pattern:

```
listDataset     ████████████████████ ~230,000 gas  (writes large strings)
purchaseDataset ██████████ ~90,000 gas             (simpler state change)
withdrawFunds   ████ ~35,000 gas                   (one balance update)
raiseDispute    █████ ~45,000 gas
resolveDispute  █████ ~50,000 gas
```

**Why does listDataset cost the most?** It writes string data (title, IPFS hash) to permanent blockchain storage (`SSTORE` opcodes). Storage writes are the most expensive EVM operation.

### Line Chart — Daily Activity

Shows transaction count and total gas consumed per day. Used to identify usage patterns over time.

### Stat Cards

| Card | Source | Meaning |
|---|---|---|
| Total Transactions | MongoDB count | All actions logged |
| Total Datasets | MongoDB count (active) | Currently listed datasets |
| Total Volume | Sum of purchase tx_cost_eth | ETH that has flowed through the marketplace |
| Unique Sellers | Distinct seller_address in datasets | Individual sellers |
| Unique Buyers | Distinct sender_address in purchase TXs | Individual buyers |

---

## 9. Database Schema

### `datasets` collection

```
{
  _id:            ObjectId        (MongoDB auto-generated)
  dataset_id:     Integer         (on-chain ID, unique index)
  title:          String
  description:    String
  ipfs_hash:      String          (CIDv0/v1 e.g. "QmXoypiz...")
  price_eth:      String          ("0.05" — string to avoid float loss)
  seller_address: String          (lowercase 0x address)
  category:       String          ("Finance", "Science", etc.)
  tags:           Array<String>
  tx_hash:        String          (listing TX hash)
  is_active:      Boolean
  purchase_count: Integer
  created_at:     ISO String
}
```

### `transactions` collection

```
{
  _id:            ObjectId
  tx_hash:        String          (unique index, 0x-prefixed)
  tx_type:        String          ("list" | "purchase" | "withdraw" | "dispute" | "resolve")
  sender_address: String          (lowercase)
  dataset_id:     Integer?        (for list/purchase)
  purchase_id:    Integer?        (for purchase/dispute/resolve)
  gas_used:       Integer         (from receipt.gasUsed)
  gas_price_gwei: String          (gas price in Gwei)
  tx_cost_eth:    String          (total cost in ETH)
  block_number:   Integer?
  status:         String          ("success" | "failed")
  timestamp:      ISO String
}
```

---

## 10. API Reference

Base URL: `http://localhost:5000`

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Health check |
| GET | `/api/datasets` | List datasets (filters: seller, category, active) |
| GET | `/api/datasets/:id` | Get dataset by on-chain ID |
| POST | `/api/datasets` | Register new dataset after listing TX |
| PATCH | `/api/datasets/:id` | Update dataset fields |
| GET | `/api/transactions` | List transactions (filters: type, address, dataset_id) |
| GET | `/api/transactions/stats` | Aggregated gas + volume stats |
| GET | `/api/transactions/:hash` | Get transaction by hash |
| POST | `/api/transactions` | Log a new transaction |

See `API_DOCS.md` for full request/response shapes.

---

## 11. Running the Project

### Prerequisites

- Node.js 22+
- Python 3.12+
- MetaMask browser extension
- MongoDB Atlas account (or local MongoDB)

### Terminal 1 — Ethereum Node

```bash
cd blockchain
npm install
npm run node
# Hardhat starts at http://127.0.0.1:8545
# Copy the private keys for Account #0 and Account #1
```

### Terminal 2 — Deploy Contract

```bash
cd blockchain
npm run deploy
# Prints: ✅ DataMarketplace deployed to: 0x5FbDB2315678afecb367f032d93F642f64180aa3
```

### Terminal 3 — Flask Backend

```bash
cd backend
pip install -r requirements.txt
# Copy .env.example to .env and fill in MONGO_URI
python app.py
# API starts at http://localhost:5000
```

### Seed Demo Data

```bash
# After backend is running:
cd blockchain
npm run seed
```

### Terminal 4 — Frontend

```bash
cd frontend
bun install
bun run dev
# Opens at http://localhost:3000
```

### MetaMask Setup

1. Add network: RPC `http://127.0.0.1:8545`, Chain ID `31337`, Currency `ETH`
2. Import Account #0 (seller) using its private key from the Hardhat terminal
3. Import Account #1 (buyer) using its private key
4. Switch between accounts to simulate buyer/seller interactions

### Demo Flow

```
1. Open localhost:3000
2. Click Connect MetaMask → approve
3. Go to /marketplace → click "List New Dataset" → fill form → MetaMask confirms
4. Switch MetaMask to Account #1 (buyer)
5. Click "Purchase Dataset" on any listing → MetaMask shows ETH transfer → confirm
6. Switch back to Account #0 (seller)
7. Go to /transactions → click "Withdraw Funds" → MetaMask confirms
8. Go to /gas-dashboard → see charts populate with real gas data
```

---

## Security Notes

- Private keys never leave MetaMask — the app only sees public addresses
- `backend/.env` contains the MongoDB URI and is excluded from git via `.gitignore`
- `blockchain/deployed.json` (contract address) is also gitignored — regenerated on each deploy
- The Hardhat private keys in this README are **public test keys** — never use them on mainnet
