"""
Removes MongoDB dataset/transaction records that have no matching on-chain entry.
Run when the Hardhat node has been restarted: python cleanup_db.py

Keeps only dataset_id 1, 2, 3 (from the current seed).
"""
from dotenv import load_dotenv
load_dotenv()
from database import init_db

db = init_db()

# Show current state
total_datasets = db.datasets.count_documents({})
total_txs = db.transactions.count_documents({})
print(f"Before: {total_datasets} datasets, {total_txs} transactions")

# Remove datasets 4, 5, 6 (stale from previous node session)
result = db.datasets.delete_many({"dataset_id": {"$gt": 3}})
print(f"Removed {result.deleted_count} stale datasets (IDs > 3)")

# Remove transactions that reference those stale datasets
result2 = db.transactions.delete_many({"dataset_id": {"$gt": 3}})
print(f"Removed {result2.deleted_count} stale transactions")

# Show final state
print(f"\nAfter:  {db.datasets.count_documents({})} datasets, {db.transactions.count_documents({})} transactions")
print("\nRemaining datasets:")
for d in db.datasets.find({}, {"dataset_id": 1, "title": 1, "price_eth": 1, "is_active": 1}):
    print(f"  #{d['dataset_id']} {d['title']} — {d['price_eth']} ETH (active={d['is_active']})")
print("\n✅ Done. Marketplace now shows only on-chain datasets.")
