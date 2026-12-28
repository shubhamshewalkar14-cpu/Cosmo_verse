import asyncio
from datetime import datetime, timezone

import httpx
import pytest

from app.cache import TTLCache
from app.services import celestrak_service as service


@pytest.mark.parametrize("field,expected", [
    ("57001.00000000", "1957-01-01T00:00:00+00:00"),
    ("56366.50000000", "2056-12-31T12:00:00+00:00"),
    ("00000.00000000", "1999-12-31T00:00:00+00:00"),
    ("25015.51234567", "2025-01-15T12:17:46.665888+00:00"),
])
def test_epoch(field, expected):
    assert service.tle_epoch("1 25544U 98067A   " + field).isoformat() == expected


@pytest.mark.parametrize("field", ["25366.00000000", "25012", "XX015.12345678"])
def test_invalid_epoch(field):
    with pytest.raises(ValueError):
        service.tle_epoch("1 25544U 98067A   " + field)


@pytest.mark.parametrize("available", [True, False])
def test_download_time_partial_failure_and_cache(monkeypatch, available):
    calls = []
    fixture = service.FALLBACK_SATELLITES[0]

    async def get(_client, url):
        calls.append(url)
        ok = available and "CATNR=25544" in url
        return httpx.Response(200 if ok else 503, request=httpx.Request("GET", url),
                              text=f"ISS\n{fixture['tleLine1']}\n{fixture['tleLine2']}")

    monkeypatch.setattr(service, "api_cache", TTLCache())
    monkeypatch.setattr(httpx.AsyncClient, "get", get)
    start = datetime.now(timezone.utc)
    feed = asyncio.run(service.fetch_celestrak_tle())
    cached = asyncio.run(service.fetch_celestrak_tle())
    assert len(calls) == len(service.TRACKED_NORAD)
    if available:
        assert feed["provenance"] == "LIVE"
        assert len(feed["items"]) == 1
        sat = feed["items"][0]
        assert sat["epochIso"] == "2025-01-15T12:17:46.665888+00:00"
        assert start <= datetime.fromisoformat(sat["downloadedAt"]) <= datetime.now(timezone.utc)
        assert cached["items"][0]["downloadedAt"] == sat["downloadedAt"]
        assert cached["provenance"] == cached["items"][0]["provenance"] == "CACHED"
    else:
        assert feed["provenance"] == cached["provenance"] == "OFFLINE"
        assert "downloadedAt" not in cached["items"][0]
