from flask import Blueprint, request, jsonify
from database import get_db
from datetime import datetime, timezone

datasets_bp = Blueprint("datasets", __name__)


def serialize(doc: dict) -> dict:
    doc = dict(doc)
    doc["_id"] = str(doc["_id"])
    return doc


# ── GET /api/datasets ────────────────────────────────────────────────────────
@datasets_bp.get("/datasets")
def list_datasets():
    """
    Return all datasets.

    Query params (all optional):
      - seller   : filter by seller_address (case-insensitive exact match)
      - category : filter by category (case-insensitive partial match)
      - active   : "true" (default) | "false" | "all"
    """
    db = get_db()
    query: dict = {}

    seller = request.args.get("seller", "").strip()
    category = request.args.get("category", "").strip()
    active = request.args.get("active", "true").lower()

    if seller:
        query["seller_address"] = seller.lower()
    if category:
        query["category"] = {"$regex": category, "$options": "i"}
    if active == "true":
        query["is_active"] = True
    elif active == "false":
        query["is_active"] = False
    # "all" → no filter on is_active

    docs = list(db.datasets.find(query).sort("created_at", -1))
    return jsonify([serialize(d) for d in docs])


# ── GET /api/datasets/<id> ───────────────────────────────────────────────────
@datasets_bp.get("/datasets/<int:dataset_id>")
def get_dataset(dataset_id: int):
    """Return a single dataset by its on-chain dataset_id."""
    db = get_db()
    doc = db.datasets.find_one({"dataset_id": dataset_id})
    if not doc:
        return jsonify({"error": "Dataset not found"}), 404
    return jsonify(serialize(doc))


# ── POST /api/datasets ───────────────────────────────────────────────────────
@datasets_bp.post("/datasets")
def create_dataset():
    """
    Register dataset metadata after a successful on-chain listDataset() TX.

    Required body fields:
      dataset_id      (int)   — on-chain ID returned by the contract
      title           (str)
      ipfs_hash       (str)   — CIDv0/v1 from IPFS
      price_eth       (str)   — price in ETH as decimal string, e.g. "0.05"
      seller_address  (str)   — MetaMask wallet address
      tx_hash         (str)   — listing transaction hash

    Optional body fields:
      description     (str)   — default ""
      category        (str)   — default "General"
      tags            (list)  — default []
    """
    db = get_db()
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON"}), 400

    required = ["dataset_id", "title", "ipfs_hash", "price_eth", "seller_address", "tx_hash"]
    for field in required:
        if field not in data:
            return jsonify({"error": f"Missing required field: {field}"}), 400

    if db.datasets.find_one({"dataset_id": int(data["dataset_id"])}):
        return jsonify({"error": "Dataset with this on-chain ID already exists"}), 409

    doc = {
        "dataset_id": int(data["dataset_id"]),
        "title": str(data["title"]).strip(),
        "description": str(data.get("description", "")).strip(),
        "ipfs_hash": str(data["ipfs_hash"]).strip(),
        "price_eth": str(data["price_eth"]).strip(),
        "seller_address": str(data["seller_address"]).lower().strip(),
        "category": str(data.get("category", "General")).strip(),
        "tags": list(data.get("tags", [])),
        "tx_hash": str(data["tx_hash"]).strip(),
        "is_active": True,
        "purchase_count": 0,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    result = db.datasets.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return jsonify(doc), 201


# ── PATCH /api/datasets/<id> ─────────────────────────────────────────────────
@datasets_bp.patch("/datasets/<int:dataset_id>")
def update_dataset(dataset_id: int):
    """
    Update mutable fields of a dataset record.

    Allowed body fields (at least one required):
      is_active       (bool)
      purchase_count  (int)
      description     (str)
      category        (str)
      tags            (list)
    """
    db = get_db()
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON"}), 400

    allowed = {"is_active", "purchase_count", "description", "category", "tags"}
    update = {k: v for k, v in data.items() if k in allowed}
    if not update:
        return jsonify({"error": f"No valid fields to update. Allowed: {sorted(allowed)}"}), 400

    result = db.datasets.update_one({"dataset_id": dataset_id}, {"$set": update})
    if result.matched_count == 0:
        return jsonify({"error": "Dataset not found"}), 404

    updated = db.datasets.find_one({"dataset_id": dataset_id})
    return jsonify(serialize(updated))
