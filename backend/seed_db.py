"""
One-time script to backfill MongoDB with the 3 datasets already seeded on-chain.
Run AFTER `python app.py` is started in a separate terminal.

Usage:
    cd backend
    python seed_db.py
"""
import urllib.request
import urllib.error
import json

BASE = "http://localhost:5000"

DATASETS = [
    {
        "dataset_id": 1,
        "title": "Global Stock Market Prices 2024",
        "description": "Daily OHLCV data for 500 global equities, Jan–Dec 2024",
        "ipfs_hash": "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
        "price_eth": "0.01",
        "seller_address": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
        "category": "Finance",
        "tags": ["stocks", "finance", "OHLCV", "2024"],
        "tx_hash": "0x19638df24bd1b52627ac1287a1a6138ca7d3f31e23562bb563c9adc54ec6ef77",
    },
    {
        "dataset_id": 2,
        "title": "Global Temperature Anomalies 1880–2024",
        "description": "NASA GISS Surface Temperature Analysis — monthly mean temperature anomalies",
        "ipfs_hash": "QmYwAPJzv5CZsnAzt8auV39L3zbNFLhNfGCNTVkFKPCEZZ",
        "price_eth": "0.05",
        "seller_address": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
        "category": "Science",
        "tags": ["climate", "temperature", "NASA", "environment"],
        "tx_hash": "0xcd2dd4acfc63160c6076201eac31d9011f05e7b5f91b52ffe325ba11e9a7592d",
    },
    {
        "dataset_id": 3,
        "title": "Twitter Sentiment Dataset — Tech Companies",
        "description": "500k labelled tweets (positive/negative/neutral) about FAANG companies",
        "ipfs_hash": "QmSgvgwxZGaBLqkGyWemEDqikCqU52XxsYLKtdy3vGZ8uq",
        "price_eth": "0.1",
        "seller_address": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
        "category": "NLP",
        "tags": ["NLP", "sentiment", "twitter", "social-media"],
        "tx_hash": "0x50c34bff8e2a328064eebcfb8564e93bde092945f98e48b75be50c70ae1dd074",
    },
]

TRANSACTIONS = [
    {
        "tx_hash": "0x19638df24bd1b52627ac1287a1a6138ca7d3f31e23562bb563c9adc54ec6ef77",
        "tx_type": "list",
        "sender_address": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
        "dataset_id": 1,
        "gas_used": 231346,
        "gas_price_gwei": "1.0",
        "tx_cost_eth": "0.000231346",
        "block_number": 1,
        "status": "success",
    },
    {
        "tx_hash": "0xcd2dd4acfc63160c6076201eac31d9011f05e7b5f91b52ffe325ba11e9a7592d",
        "tx_type": "list",
        "sender_address": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
        "dataset_id": 2,
        "gas_used": 259131,
        "gas_price_gwei": "1.0",
        "tx_cost_eth": "0.000259131",
        "block_number": 2,
        "status": "success",
    },
    {
        "tx_hash": "0x50c34bff8e2a328064eebcfb8564e93bde092945f98e48b75be50c70ae1dd074",
        "tx_type": "list",
        "sender_address": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
        "dataset_id": 3,
        "gas_used": 259191,
        "gas_price_gwei": "1.0",
        "tx_cost_eth": "0.000259191",
        "block_number": 3,
        "status": "success",
    },
]


def post(path, body):
    data = json.dumps(body).encode()
    req = urllib.request.Request(
        f"{BASE}{path}",
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read())


def main():
    # Quick health check
    try:
        with urllib.request.urlopen(f"{BASE}/") as r:
            health = json.loads(r.read())
            print(f"✅ Backend online: {health['message']}\n")
    except Exception as e:
        print(f"❌ Backend not reachable at {BASE}")
        print(f"   Start it first: python app.py\n   Error: {e}")
        return

    print("── Seeding datasets ─────────────────────────────")
    for ds in DATASETS:
        status, body = post("/api/datasets", ds)
        if status == 201:
            print(f"✅ Dataset {ds['dataset_id']}: {ds['title'][:40]}")
        elif status == 409:
            print(f"⚠️  Dataset {ds['dataset_id']}: already exists (skip)")
        else:
            print(f"❌ Dataset {ds['dataset_id']}: {status} — {body}")

    print("\n── Seeding transactions ─────────────────────────")
    for tx in TRANSACTIONS:
        status, body = post("/api/transactions", tx)
        if status == 201:
            print(f"✅ TX {tx['tx_hash'][:14]}... ({tx['tx_type']}, gas={tx['gas_used']})")
        elif status == 409:
            print(f"⚠️  TX {tx['tx_hash'][:14]}...: already logged (skip)")
        else:
            print(f"❌ TX {tx['tx_hash'][:14]}...: {status} — {body}")

    print("\n── Verifying ────────────────────────────────────")
    with urllib.request.urlopen(f"{BASE}/api/datasets") as r:
        datasets = json.loads(r.read())
        print(f"Datasets in DB  : {len(datasets)}")
    with urllib.request.urlopen(f"{BASE}/api/transactions") as r:
        txs = json.loads(r.read())
        print(f"Transactions in DB: {len(txs)}")
    with urllib.request.urlopen(f"{BASE}/api/transactions/stats") as r:
        stats = json.loads(r.read())
        print(f"Summary         : {stats['summary']}")

    print("\n🌱 Done — MongoDB is in sync with the chain.")


if __name__ == "__main__":
    main()
