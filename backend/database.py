import os
from pymongo import MongoClient
from dotenv import load_dotenv

load_dotenv()

# Module-level db reference — replaced by mongomock in tests
_db = None


def init_db(mongo_uri: str | None = None):
    global _db
    if mongo_uri is None:
        mongo_uri = os.getenv("MONGO_URI", "mongodb://localhost:27017/datamarketplace")

    client = MongoClient(mongo_uri)

    # Extract DB name from URI (last path segment, before any query string)
    db_name = mongo_uri.rstrip("/").split("/")[-1].split("?")[0]
    if not db_name:
        db_name = "datamarketplace"

    _db = client[db_name]

    # Ensure indexes
    _db.datasets.create_index("dataset_id", unique=True)
    _db.transactions.create_index("tx_hash", unique=True)
    _db.datasets.create_index("seller_address")
    _db.transactions.create_index("tx_type")
    _db.transactions.create_index("sender_address")

    return _db


def get_db():
    if _db is None:
        init_db()
    return _db
