"""
pytest configuration — uses mongomock so no real MongoDB is needed.
"""
import sys
import os

# Make sure the backend root is on the path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import mongomock
import pytest
import database  # the module-level _db we will monkey-patch


@pytest.fixture(autouse=True)
def mock_db():
    """
    Replace the global _db with an in-memory mongomock database for every test.
    Runs automatically (autouse=True) — no need to request it explicitly.
    """
    client = mongomock.MongoClient()
    db = client["datamarketplace_test"]

    # Patch module-level reference used by get_db()
    database._db = db

    yield db

    # Teardown: wipe collections so tests are fully isolated
    for col in db.list_collection_names():
        db.drop_collection(col)
    database._db = None


@pytest.fixture
def app(mock_db):  # depends on mock_db so it runs first
    from app import create_app
    flask_app = create_app(testing=True)
    flask_app.config["TESTING"] = True
    return flask_app


@pytest.fixture
def client(app):
    return app.test_client()
