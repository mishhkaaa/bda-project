from flask import Blueprint, request, jsonify
from database import get_db
from datetime import datetime, timezone
from collections import defaultdict

transactions_bp = Blueprint("transactions", __name__)

VALID_TX_TYPES = {"list", "purchase", "withdraw", "dispute", "resolve"}


def serialize(doc: dict) -> dict:
    doc = dict(doc)
    doc["_id"] = str(doc["_id"])
    return doc


# ── GET /api/transactions/stats ──────────────────────────────────────────────
# IMPORTANT: this route must be registered before /transactions/<tx_hash>
@transactions_bp.get("/transactions/stats")
def get_stats():
    """
    Return aggregated statistics for the Gas Dashboard.

    Response shape:
    {
      "gas_by_action": [
        { "_id": "list", "avg_gas": 180000, "total_gas": 540000, "count": 3 },
        ...
      ],
      "daily_activity": [
        { "date": "2025-04-01", "count": 4, "total_gas": 620000 },
        ...           ← last 30 calendar days with at least 1 TX
      ],
      "summary": {
        "total_transactions": 10,
        "total_datasets":     3,
        "total_volume_eth":   0.16,
        "unique_sellers":     2,
        "unique_buyers":      5
      }
    }
    """
    db = get_db()

    all_txs = list(db.transactions.find({}, {"_id": 0, "tx_type": 1, "gas_used": 1,
                                              "tx_cost_eth": 1, "sender_address": 1,
                                              "timestamp": 1}))

    # ── gas by action ──
    gas_accum: dict[str, dict] = defaultdict(lambda: {"total_gas": 0, "count": 0})
    daily_accum: dict[str, dict] = defaultdict(lambda: {"count": 0, "total_gas": 0})
    total_volume = 0.0
    buyers: set[str] = set()

    for tx in all_txs:
        tx_type = tx.get("tx_type", "unknown")
        gas = tx.get("gas_used", 0) or 0

        gas_accum[tx_type]["total_gas"] += gas
        gas_accum[tx_type]["count"] += 1

        # Date-bucket from ISO timestamp string ("2025-04-09T10:30:00+00:00")
        ts = tx.get("timestamp", "")
        if ts:
            date = ts[:10]
            daily_accum[date]["count"] += 1
            daily_accum[date]["total_gas"] += gas

        if tx_type == "purchase":
            total_volume += float(tx.get("tx_cost_eth", "0") or "0")
            addr = tx.get("sender_address", "")
            if addr:
                buyers.add(addr)

    gas_by_action = sorted(
        [
            {
                "_id": tx_type,
                "avg_gas": int(v["total_gas"] / v["count"]) if v["count"] else 0,
                "total_gas": v["total_gas"],
                "count": v["count"],
            }
            for tx_type, v in gas_accum.items()
        ],
        key=lambda x: -x["total_gas"],
    )

    # Last 30 days sorted ascending
    daily_activity = [
        {"date": date, "count": v["count"], "total_gas": v["total_gas"]}
        for date, v in sorted(daily_accum.items())
    ][-30:]

    sellers = db.datasets.distinct("seller_address")
    total_datasets = db.datasets.count_documents({"is_active": True})

    return jsonify(
        {
            "gas_by_action": gas_by_action,
            "daily_activity": daily_activity,
            "summary": {
                "total_transactions": len(all_txs),
                "total_datasets": total_datasets,
                "total_volume_eth": round(total_volume, 6),
                "unique_sellers": len(sellers),
                "unique_buyers": len(buyers),
            },
        }
    )


# ── GET /api/transactions ────────────────────────────────────────────────────
@transactions_bp.get("/transactions")
def list_transactions():
    """
    Return transactions with optional filters.

    Query params (all optional):
      - type       : tx_type filter (list | purchase | withdraw | dispute | resolve)
      - address    : sender_address filter (case-insensitive)
      - dataset_id : on-chain dataset ID filter (int)
      - limit      : max records to return (default 100, max 500)
    """
    db = get_db()
    query: dict = {}

    tx_type = request.args.get("type", "").strip()
    address = request.args.get("address", "").strip()
    dataset_id = request.args.get("dataset_id", "").strip()
    limit = min(int(request.args.get("limit", 100)), 500)

    if tx_type:
        query["tx_type"] = tx_type
    if address:
        query["sender_address"] = address.lower()
    if dataset_id:
        query["dataset_id"] = int(dataset_id)

    docs = list(db.transactions.find(query).sort("timestamp", -1).limit(limit))
    return jsonify([serialize(d) for d in docs])


# ── GET /api/transactions/<tx_hash> ─────────────────────────────────────────
@transactions_bp.get("/transactions/<tx_hash>")
def get_transaction(tx_hash: str):
    """Return a single transaction by its on-chain tx hash."""
    db = get_db()
    doc = db.transactions.find_one({"tx_hash": tx_hash})
    if not doc:
        return jsonify({"error": "Transaction not found"}), 404
    return jsonify(serialize(doc))


# ── POST /api/transactions ───────────────────────────────────────────────────
@transactions_bp.post("/transactions")
def create_transaction():
    """
    Log an on-chain transaction.

    Required body fields:
      tx_hash         (str)   — 0x-prefixed transaction hash
      tx_type         (str)   — one of: list | purchase | withdraw | dispute | resolve
      sender_address  (str)   — MetaMask account that signed the TX
      gas_used        (int)   — from ethers receipt.gasUsed

    Optional body fields:
      dataset_id      (int)   — relevant on-chain dataset ID
      purchase_id     (int)   — relevant on-chain purchase ID
      gas_price_gwei  (str)   — gas price in Gwei as decimal string
      tx_cost_eth     (str)   — total cost in ETH as decimal string
      block_number    (int)   — block the TX was mined in
      status          (str)   — "success" (default) | "failed"
    """
    db = get_db()
    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON"}), 400

    required = ["tx_hash", "tx_type", "sender_address", "gas_used"]
    for field in required:
        if field not in data:
            return jsonify({"error": f"Missing required field: {field}"}), 400

    if data["tx_type"] not in VALID_TX_TYPES:
        return jsonify(
            {"error": f"Invalid tx_type. Must be one of: {', '.join(sorted(VALID_TX_TYPES))}"}
        ), 400

    if db.transactions.find_one({"tx_hash": str(data["tx_hash"])}):
        return jsonify({"error": "Transaction with this hash already logged"}), 409

    doc = {
        "tx_hash": str(data["tx_hash"]).strip(),
        "tx_type": str(data["tx_type"]).strip(),
        "sender_address": str(data["sender_address"]).lower().strip(),
        "dataset_id": data.get("dataset_id"),
        "purchase_id": data.get("purchase_id"),
        "gas_used": int(data["gas_used"]),
        "gas_price_gwei": str(data.get("gas_price_gwei", "0")).strip(),
        "tx_cost_eth": str(data.get("tx_cost_eth", "0")).strip(),
        "block_number": data.get("block_number"),
        "status": str(data.get("status", "success")).strip(),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

    result = db.transactions.insert_one(doc)
    doc["_id"] = str(result.inserted_id)
    return jsonify(doc), 201
