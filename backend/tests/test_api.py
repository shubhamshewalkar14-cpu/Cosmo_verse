"""API test suite for CosmoVerse FastAPI backend."""

import pytest
from fastapi.testclient import TestClient
from app.config import Settings
from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c


def test_local_origins_and_explicit_override(monkeypatch):
    monkeypatch.delenv("CORS_ORIGINS", raising=False)
    assert set(Settings(_env_file=None).cors_origin_list) == {
        f"http://{host}:{port}"
        for host in ("localhost", "127.0.0.1") for port in (5173, 4173)
    }
    monkeypatch.setenv("CORS_ORIGINS", "https://example.org")
    assert Settings(_env_file=None).cors_origin_list == ["https://example.org"]


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert "gemini_configured" in body


def test_celestial_endpoints(client):
    res = client.get("/api/celestial")
    assert res.status_code == 200
    assert len(res.json()["items"]) == 10

    earth = client.get("/api/celestial/earth")
    assert earth.status_code == 200
    assert earth.json()["name"] == "Earth"

    missing = client.get("/api/celestial/nonexistent")
    assert missing.status_code == 404


def test_assistant_offline_reply(client):
    res = client.post("/api/assistant/chat", json={"message": "Tell me about Saturn", "context": "Saturn"})
    assert res.status_code == 200
    body = res.json()
    assert "Saturn" in body["reply"]
    assert body["source"] in ("gemini", "offline-knowledge")


def test_bookmarks_and_quiz_crud(client):
    bm = client.post(
        "/api/user/bookmarks",
        json={"user_id": "test-user", "object_id": "mars", "object_name": "Mars", "category": "planet"},
    )
    assert bm.status_code == 201
    bm_id = bm.json()["id"]

    listing = client.get("/api/user/bookmarks?user_id=test-user")
    assert listing.status_code == 200
    assert any(i["object_id"] == "mars" for i in listing.json()["items"])

    deleted = client.delete(f"/api/user/bookmarks/{bm_id}")
    assert deleted.status_code == 200

    quiz = client.post(
        "/api/user/quizzes",
        json={"user_id": "test-user", "quiz_id": "core", "score": 7, "total": 8},
    )
    assert quiz.status_code == 201
    assert quiz.json()["percentage"] == 87.5
