"""Exercise a fresh application import with the public host environment."""

import asyncio
import os
import subprocess
import sys
from pathlib import Path

import httpx
from app.cache import TTLCache
from app.services import exoplanet_service, nasa_service


def test_slow_nasa_returns_offline_before_browser_and_does_not_relabel(monkeypatch):
    calls = []

    async def slow(client, url, **kwargs):
        calls.append(url)
        await asyncio.sleep(10)

    monkeypatch.setattr(nasa_service, "api_cache", TTLCache())
    monkeypatch.setattr(nasa_service, "UPSTREAM_SECONDS", 0.05)
    monkeypatch.setattr(httpx.AsyncClient, "get", slow)
    for fetch in (nasa_service.get_apod, nasa_service.get_neo_feed):
        result = asyncio.run(asyncio.wait_for(fetch(), timeout=2))
        assert result["provenance"] == "OFFLINE"
        assert asyncio.run(fetch()) == result
    assert len(calls) == 2


def test_sync_outage_preserves_snapshot_and_limits_retries(monkeypatch, tmp_path):
    calls = []

    async def offline(client, url, **kwargs):
        calls.append(url)
        raise httpx.ConnectError("offline")

    monkeypatch.setattr(exoplanet_service, "CACHE_FILE", tmp_path / "cache.json")
    monkeypatch.setattr(httpx.AsyncClient, "get", offline)
    store = exoplanet_service.ExoplanetCatalogStore()
    snapshot = store.meta()
    assert snapshot["loaded_count"] > 0
    assert asyncio.run(store.sync_from_nasa()) == snapshot
    assert asyncio.run(store.sync_from_nasa(force=True)) == snapshot
    assert calls == [exoplanet_service.TAP_URL]


def test_slow_catalog_returns_snapshot_within_combined_budget(monkeypatch, tmp_path):
    async def slow(client, url, **kwargs):
        await asyncio.sleep(10)

    monkeypatch.setattr(exoplanet_service, "CACHE_FILE", tmp_path / "cache.json")
    monkeypatch.setattr(exoplanet_service, "CATALOG_FETCH_SECONDS", 0.05)
    monkeypatch.setattr(exoplanet_service, "MANUAL_SYNC_SECONDS", 0.05)
    monkeypatch.setattr(httpx.AsyncClient, "get", slow)
    for force in (False, True):
        store = exoplanet_service.ExoplanetCatalogStore()
        snapshot = store.meta()
        result = asyncio.run(asyncio.wait_for(store.sync_from_nasa(force=force), timeout=2))
        assert result == snapshot
        assert result["provenance"] == "OFFLINE"
        assert not store._syncing


def test_public_api(tmp_path):
    env = dict(os.environ, PUBLIC_DEPLOYMENT="true",
               CORS_ORIGINS="https://example.org",
               DATABASE_URL=f"sqlite:///{(tmp_path / 'public.db').as_posix()}")
    subprocess.run([sys.executable, "-c", """
from fastapi.testclient import TestClient
from app.main import app

with TestClient(app) as client:
    for origin in ('https://example.org', 'https://other.example.org'):
        response = client.get('/api/health', headers={'Origin': origin})
        assert response.status_code == 200
        assert response.headers.get('access-control-allow-origin') == (
            origin if origin == 'https://example.org' else None)
    assert client.get('/api/celestial/earth').json()['name'] == 'Earth'
    assert client.get('/api/user/bookmarks').status_code == 404
    assert client.delete('/api/user/bookmarks/1').status_code == 404
    assert client.post('/api/user/quizzes', json={}).status_code == 404
"""], check=True, cwd=Path(__file__).resolve().parents[1], env=env, timeout=30)
