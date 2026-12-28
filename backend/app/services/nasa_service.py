"""NASA public API integration with TTL caching and honest fallback."""

import asyncio
from datetime import datetime, timezone
import logging
import httpx
from app.config import get_settings
from app.cache import api_cache
from app.data.catalog import FALLBACK_NEO

logger = logging.getLogger("cosmoverse.nasa")

# Leave time for the fallback to reach the browser before its 4.5 s deadline.
UPSTREAM_SECONDS = 3.5


async def get_apod() -> dict:
    cached = api_cache.get("nasa:apod")
    if cached:
        return cached if not cached["url"] else {**cached, "provenance": "CACHED"}

    settings = get_settings()
    url = "https://api.nasa.gov/planetary/apod"
    params = {"api_key": settings.nasa_api_key}
    fetched_at = datetime.now(timezone.utc).isoformat()

    try:
        async with asyncio.timeout(UPSTREAM_SECONDS), httpx.AsyncClient(timeout=UPSTREAM_SECONDS) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()
            result = {
                "title": data.get("title", "NASA APOD"),
                "explanation": data.get("explanation", ""),
                "date": data.get("date", ""),
                "url": data.get("url", ""),
                "hdurl": data.get("hdurl"),
                "media_type": data.get("media_type", "image"),
                "copyright": data.get("copyright"),
                "provenance": "LIVE",
                "source": "NASA APOD API (api.nasa.gov)",
                "fetched_at": fetched_at,
            }
            api_cache.set("nasa:apod", result, ttl=settings.api_cache_ttl_seconds)
            return result
    except Exception as exc:
        logger.warning("NASA APOD unavailable: %s", type(exc).__name__)
        fallback = {
            "title": "NASA APOD Temporarily Unavailable",
            "explanation": "Could not reach api.nasa.gov (rate-limited or offline). Configure NASA_API_KEY in backend/.env for higher quotas.",
            "date": datetime.now(timezone.utc).strftime("%Y-%m-%d"),
            "url": "",
            "media_type": "image",
            "provenance": "OFFLINE",
            "source": "Backend Offline Fallback (No fabricated image)",
            "fetched_at": fetched_at,
        }
        # Negative-cache briefly (5 min) so repeated dashboard loads remain snappy
        api_cache.set("nasa:apod", fallback, ttl=300)
        return fallback


async def get_neo_feed() -> dict:
    cached = api_cache.get("nasa:neo")
    if cached:
        if cached["provenance"] == "OFFLINE":
            return cached
        return {**cached, "provenance": "CACHED",
                "items": [{**item, "provenance": "CACHED"} for item in cached["items"]]}

    settings = get_settings()
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    url = "https://api.nasa.gov/neo/rest/v1/feed"
    params = {"start_date": today, "end_date": today, "api_key": settings.nasa_api_key}

    try:
        async with asyncio.timeout(UPSTREAM_SECONDS), httpx.AsyncClient(timeout=UPSTREAM_SECONDS) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            payload = resp.json()
            raw_list = payload.get("near_earth_objects", {}).get(today, [])
            items = []
            for neo in raw_list[:10]:
                dia = neo.get("estimated_diameter", {}).get("meters", {})
                approach = (neo.get("close_approach_data") or [{}])[0]
                vel = float(approach.get("relative_velocity", {}).get("kilometers_per_second", 0))
                miss = float(approach.get("miss_distance", {}).get("kilometers", 0))
                items.append(
                    {
                        "id": str(neo.get("id", "")),
                        "name": neo.get("name", "Unknown NEO"),
                        "estimatedDiameterMeters": {
                            "min": round(float(dia.get("estimated_diameter_min", 0))),
                            "max": round(float(dia.get("estimated_diameter_max", 0))),
                        },
                        "relativeVelocityKms": round(vel, 2),
                        "missDistanceKm": round(miss),
                        "closeApproachDate": approach.get("close_approach_date", today),
                        "isPotentiallyHazardous": bool(neo.get("is_potentially_hazardous_asteroid", False)),
                        "provenance": "LIVE",
                        "source": "NASA NeoWs API",
                    }
                )
            result = {"items": items, "provenance": "LIVE", "source": "NASA NeoWs API"}
            api_cache.set("nasa:neo", result, ttl=settings.api_cache_ttl_seconds)
            return result
    except Exception as exc:
        logger.warning("NASA NeoWs unavailable: %s", type(exc).__name__)
        fallback = {
            "items": FALLBACK_NEO,
            "provenance": "OFFLINE",
            "source": "Bundled JPL CNEOS Reference (Offline Fallback)",
        }
        api_cache.set("nasa:neo", fallback, ttl=60)
        return fallback
