"""
Full test suite for the DataMarketplace Flask API.
Run with:  cd backend && pytest tests/ -v
"""
import pytest


# ─────────────────────────────────────────────────────────────────────────────
# Fixtures / helpers
# ─────────────────────────────────────────────────────────────────────────────

DATASET = {
    "dataset_id": 1,
    "title": "Financial Trends Q4 2024",
    "description": "Monthly metrics for the financial sector",
    "ipfs_hash": "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco",
    "price_eth": "0.05",
    "seller_address": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
    "category": "Finance",
    "tags": ["finance", "q4", "2024"],
    "tx_hash": "0xaaa1111111111111111111111111111111111111111111111111111111111111",
}

DATASET_2 = {
    "dataset_id": 2,
    "title": "Climate Data 2023",
    "description": "Global temperature readings",
    "ipfs_hash": "QmYwAPJzv5CZsnAzt8auV39L3zbNFLhNfGCNTVkFKPCEZZ",
    "price_eth": "0.01",
    "seller_address": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    "category": "Science",
    "tags": ["climate", "environment"],
    "tx_hash": "0xbbb2222222222222222222222222222222222222222222222222222222222222",
}

TX_LIST = {
    "tx_hash": "0xaaa1111111111111111111111111111111111111111111111111111111111111",
    "tx_type": "list",
    "sender_address": "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
    "dataset_id": 1,
    "gas_used": 180_000,
    "gas_price_gwei": "2",
    "tx_cost_eth": "0.00036",
    "block_number": 10_001,
    "status": "success",
}

TX_PURCHASE = {
    "tx_hash": "0xccc3333333333333333333333333333333333333333333333333333333333333",
    "tx_type": "purchase",
    "sender_address": "0x70997970C51812dc3A010C7d01b50e0d17dc79C8",
    "dataset_id": 1,
    "purchase_id": 1,
    "gas_used": 90_000,
    "gas_price_gwei": "2",
    "tx_cost_eth": "0.00018",
    "block_number": 10_050,
    "status": "success",
}


def post_dataset(client, data=None):
    return client.post("/api/datasets", json=data or DATASET)


def post_tx(client, data=None):
    return client.post("/api/transactions", json=data or TX_LIST)


# ─────────────────────────────────────────────────────────────────────────────
# Health check
# ─────────────────────────────────────────────────────────────────────────────

class TestHealth:
    def test_root_returns_ok(self, client):
        r = client.get("/")
        assert r.status_code == 200
        assert r.get_json()["status"] == "ok"

    def test_unknown_route_returns_404(self, client):
        r = client.get("/api/nonexistent")
        assert r.status_code == 404


# ─────────────────────────────────────────────────────────────────────────────
# Dataset endpoints
# ─────────────────────────────────────────────────────────────────────────────

class TestDatasets:

    # ── list (GET /api/datasets) ──────────────────────────────────────────────

    def test_list_empty(self, client):
        r = client.get("/api/datasets")
        assert r.status_code == 200
        assert r.get_json() == []

    def test_list_returns_all_active(self, client):
        post_dataset(client, DATASET)
        post_dataset(client, DATASET_2)
        r = client.get("/api/datasets")
        assert r.status_code == 200
        assert len(r.get_json()) == 2

    def test_filter_by_seller(self, client):
        post_dataset(client, DATASET)
        post_dataset(client, DATASET_2)
        r = client.get(f"/api/datasets?seller={DATASET['seller_address']}")
        assert r.status_code == 200
        results = r.get_json()
        assert len(results) == 1
        assert results[0]["dataset_id"] == 1

    def test_filter_by_category(self, client):
        post_dataset(client, DATASET)
        post_dataset(client, DATASET_2)
        r = client.get("/api/datasets?category=Finance")
        assert r.status_code == 200
        results = r.get_json()
        assert len(results) == 1
        assert results[0]["category"] == "Finance"

    def test_filter_category_case_insensitive(self, client):
        post_dataset(client, DATASET)
        r = client.get("/api/datasets?category=finance")
        assert r.status_code == 200
        assert len(r.get_json()) == 1

    def test_filter_active_false(self, client):
        post_dataset(client, DATASET)
        client.patch("/api/datasets/1", json={"is_active": False})
        r = client.get("/api/datasets?active=false")
        assert r.status_code == 200
        assert len(r.get_json()) == 1

    def test_filter_active_all(self, client):
        post_dataset(client, DATASET)
        client.patch("/api/datasets/1", json={"is_active": False})
        post_dataset(client, DATASET_2)
        r = client.get("/api/datasets?active=all")
        assert r.status_code == 200
        assert len(r.get_json()) == 2

    # ── create (POST /api/datasets) ───────────────────────────────────────────

    def test_create_success(self, client):
        r = post_dataset(client)
        assert r.status_code == 201
        data = r.get_json()
        assert data["dataset_id"] == 1
        assert data["title"] == DATASET["title"]
        assert data["seller_address"] == DATASET["seller_address"].lower()
        assert data["is_active"] is True
        assert data["purchase_count"] == 0
        assert "_id" in data
        assert "created_at" in data

    def test_create_missing_required_field(self, client):
        for field in ["dataset_id", "title", "ipfs_hash", "price_eth", "seller_address", "tx_hash"]:
            incomplete = {k: v for k, v in DATASET.items() if k != field}
            r = client.post("/api/datasets", json=incomplete)
            assert r.status_code == 400, f"Expected 400 when missing {field}"
            assert "Missing required field" in r.get_json()["error"]

    def test_create_duplicate_dataset_id(self, client):
        post_dataset(client)
        r = post_dataset(client)
        assert r.status_code == 409

    def test_create_no_body(self, client):
        r = client.post("/api/datasets", content_type="application/json")
        assert r.status_code == 400

    def test_create_defaults(self, client):
        minimal = {
            "dataset_id": 99,
            "title": "Minimal Dataset",
            "ipfs_hash": "QmMinimal",
            "price_eth": "0.01",
            "seller_address": "0xDEAD",
            "tx_hash": "0xDEAD",
        }
        r = client.post("/api/datasets", json=minimal)
        assert r.status_code == 201
        data = r.get_json()
        assert data["category"] == "General"
        assert data["tags"] == []
        assert data["description"] == ""

    # ── get by id (GET /api/datasets/<id>) ────────────────────────────────────

    def test_get_by_id_success(self, client):
        post_dataset(client)
        r = client.get("/api/datasets/1")
        assert r.status_code == 200
        assert r.get_json()["dataset_id"] == 1

    def test_get_by_id_not_found(self, client):
        r = client.get("/api/datasets/999")
        assert r.status_code == 404
        assert "not found" in r.get_json()["error"].lower()

    # ── update (PATCH /api/datasets/<id>) ────────────────────────────────────

    def test_update_purchase_count(self, client):
        post_dataset(client)
        r = client.patch("/api/datasets/1", json={"purchase_count": 3})
        assert r.status_code == 200
        assert r.get_json()["purchase_count"] == 3

    def test_update_is_active(self, client):
        post_dataset(client)
        r = client.patch("/api/datasets/1", json={"is_active": False})
        assert r.status_code == 200
        assert r.get_json()["is_active"] is False

    def test_update_invalid_field_ignored(self, client):
        post_dataset(client)
        r = client.patch("/api/datasets/1", json={"hacker_field": "evil"})
        assert r.status_code == 400

    def test_update_not_found(self, client):
        r = client.patch("/api/datasets/999", json={"is_active": False})
        assert r.status_code == 404


# ─────────────────────────────────────────────────────────────────────────────
# Transaction endpoints
# ─────────────────────────────────────────────────────────────────────────────

class TestTransactions:

    # ── list (GET /api/transactions) ──────────────────────────────────────────

    def test_list_empty(self, client):
        r = client.get("/api/transactions")
        assert r.status_code == 200
        assert r.get_json() == []

    def test_list_returns_all(self, client):
        post_tx(client, TX_LIST)
        post_tx(client, TX_PURCHASE)
        r = client.get("/api/transactions")
        assert r.status_code == 200
        assert len(r.get_json()) == 2

    def test_filter_by_type(self, client):
        post_tx(client, TX_LIST)
        post_tx(client, TX_PURCHASE)
        r = client.get("/api/transactions?type=purchase")
        assert r.status_code == 200
        results = r.get_json()
        assert len(results) == 1
        assert results[0]["tx_type"] == "purchase"

    def test_filter_by_type_no_match(self, client):
        post_tx(client, TX_LIST)
        r = client.get("/api/transactions?type=withdraw")
        assert r.status_code == 200
        assert r.get_json() == []

    def test_filter_by_address(self, client):
        post_tx(client, TX_LIST)
        post_tx(client, TX_PURCHASE)
        addr = TX_LIST["sender_address"]
        r = client.get(f"/api/transactions?address={addr}")
        assert r.status_code == 200
        results = r.get_json()
        assert len(results) == 1
        assert results[0]["sender_address"] == addr.lower()

    def test_filter_by_dataset_id(self, client):
        post_tx(client, TX_LIST)
        r = client.get("/api/transactions?dataset_id=1")
        assert r.status_code == 200
        assert len(r.get_json()) == 1

    # ── create (POST /api/transactions) ───────────────────────────────────────

    def test_create_success(self, client):
        r = post_tx(client)
        assert r.status_code == 201
        data = r.get_json()
        assert data["tx_hash"] == TX_LIST["tx_hash"]
        assert data["tx_type"] == "list"
        assert data["gas_used"] == 180_000
        assert data["sender_address"] == TX_LIST["sender_address"].lower()
        assert "_id" in data
        assert "timestamp" in data

    def test_create_all_tx_types(self, client):
        base = TX_LIST.copy()
        for i, tx_type in enumerate(["list", "purchase", "withdraw", "dispute", "resolve"]):
            base["tx_hash"] = f"0x{'a' * 63}{i}"
            base["tx_type"] = tx_type
            r = client.post("/api/transactions", json=base)
            assert r.status_code == 201, f"Failed for tx_type={tx_type}"

    def test_create_missing_required_field(self, client):
        for field in ["tx_hash", "tx_type", "sender_address", "gas_used"]:
            incomplete = {k: v for k, v in TX_LIST.items() if k != field}
            r = client.post("/api/transactions", json=incomplete)
            assert r.status_code == 400, f"Expected 400 when missing {field}"

    def test_create_invalid_tx_type(self, client):
        bad = {**TX_LIST, "tx_type": "hack"}
        r = client.post("/api/transactions", json=bad)
        assert r.status_code == 400
        assert "Invalid tx_type" in r.get_json()["error"]

    def test_create_duplicate_tx_hash(self, client):
        post_tx(client)
        r = post_tx(client)
        assert r.status_code == 409

    def test_create_no_body(self, client):
        r = client.post("/api/transactions", content_type="application/json")
        assert r.status_code == 400

    def test_create_optional_fields_default(self, client):
        minimal = {
            "tx_hash": "0x" + "f" * 64,
            "tx_type": "withdraw",
            "sender_address": "0xSeller",
            "gas_used": 30_000,
        }
        r = client.post("/api/transactions", json=minimal)
        assert r.status_code == 201
        data = r.get_json()
        assert data["status"] == "success"
        assert data["gas_price_gwei"] == "0"
        assert data["tx_cost_eth"] == "0"
        assert data["dataset_id"] is None

    # ── get by hash (GET /api/transactions/<tx_hash>) ─────────────────────────

    def test_get_by_hash_success(self, client):
        post_tx(client)
        r = client.get(f"/api/transactions/{TX_LIST['tx_hash']}")
        assert r.status_code == 200
        assert r.get_json()["tx_hash"] == TX_LIST["tx_hash"]

    def test_get_by_hash_not_found(self, client):
        r = client.get("/api/transactions/0xnotfound")
        assert r.status_code == 404


# ─────────────────────────────────────────────────────────────────────────────
# Stats endpoint
# ─────────────────────────────────────────────────────────────────────────────

class TestStats:

    def test_stats_empty_db(self, client):
        r = client.get("/api/transactions/stats")
        assert r.status_code == 200
        data = r.get_json()
        assert "gas_by_action" in data
        assert "daily_activity" in data
        assert "summary" in data
        assert data["summary"]["total_transactions"] == 0
        assert data["summary"]["total_volume_eth"] == 0
        assert data["summary"]["unique_buyers"] == 0

    def test_stats_with_transactions(self, client):
        # Seed: 1 dataset, 1 list TX, 1 purchase TX
        post_dataset(client, DATASET)
        post_tx(client, TX_LIST)
        post_tx(client, TX_PURCHASE)

        r = client.get("/api/transactions/stats")
        assert r.status_code == 200
        data = r.get_json()

        summary = data["summary"]
        assert summary["total_transactions"] == 2
        assert summary["total_datasets"] == 1
        assert summary["unique_sellers"] == 1
        assert summary["unique_buyers"] == 1
        assert summary["total_volume_eth"] == pytest.approx(
            float(TX_PURCHASE["tx_cost_eth"]), abs=1e-9
        )

        gas_actions = {g["_id"]: g for g in data["gas_by_action"]}
        assert "list" in gas_actions
        assert gas_actions["list"]["gas_used"] if "gas_used" in gas_actions["list"] else gas_actions["list"]["total_gas"] > 0
        assert "purchase" in gas_actions

        assert len(data["daily_activity"]) >= 1
        today_entry = data["daily_activity"][-1]
        assert today_entry["count"] == 2

    def test_stats_volume_sums_only_purchases(self, client):
        post_tx(client, TX_LIST)    # not a purchase — should not add to volume
        post_tx(client, TX_PURCHASE)

        r = client.get("/api/transactions/stats")
        data = r.get_json()
        assert data["summary"]["total_volume_eth"] == pytest.approx(
            float(TX_PURCHASE["tx_cost_eth"]), abs=1e-9
        )

    def test_stats_route_not_matched_as_tx_hash(self, client):
        # /api/transactions/stats must NOT be caught by /api/transactions/<tx_hash>
        r = client.get("/api/transactions/stats")
        assert r.status_code == 200
        assert "summary" in r.get_json()

    def test_gas_by_action_sorted_descending(self, client):
        # list TX uses more gas than purchase TX
        post_tx(client, TX_LIST)
        post_tx(client, TX_PURCHASE)

        r = client.get("/api/transactions/stats")
        gas = r.get_json()["gas_by_action"]
        gas_totals = [g["total_gas"] for g in gas]
        assert gas_totals == sorted(gas_totals, reverse=True)
