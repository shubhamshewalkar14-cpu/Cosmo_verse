"""CelesTrak orbital element (TLE/GP) fetcher with caching and fallback."""

from datetime import datetime, timezone
import logging
import httpx
from app.cache import api_cache
from app.config import get_settings
from app.data.catalog import FALLBACK_SATELLITES

logger = logging.getLogger("cosmoverse.celestrak")

TRACKED_NORAD = {
    "25544": ("iss", "station", "International", "Crewed low Earth orbit research station."),
    "20580": ("hubble", "telescope", "NASA / ESA", "Optical and ultraviolet space telescope."),
    "43013": ("noaa-20", "weather", "NOAA", "Sun-synchronous weather satellite."),
    "33591": ("noaa-19", "weather", "NOAA", "Polar-orbiting environmental satellite."),
    "43873": ("gps-biii-01", "gps", "U.S. Space Force", "Medium Earth orbit GPS satellite."),
}


async def fetch_celestrak_tle() -> dict:
    cached = api_cache.get("celestrak:tle")
    if cached:
        return {**cached, "provenance": "CACHED"}

    settings = get_settings()
    items = []
    now_iso = datetime.now(timezone.utc).isoformat()
    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            for norad, (sid, cat, operator, desc) in TRACKED_NORAD.items():
                url = f"https://celestrak.org/NORAD/elements/gp.php?CATNR={norad}&FORMAT=TLE"
                resp = await client.get(url)
                resp.raise_for_status()
                lines = [ln.strip() for ln in resp.text.splitlines() if ln.strip()]
                if len(lines) >= 3 and lines[1].startswith("1 ") and lines[2].startswith("2 "):
                    items.append(
                        {
                            "id": sid,
                            "name": lines[0],
                            "noradId": norad,
                            "category": cat,
                            "operator": operator,
                            "tleLine1": lines[1],
                            "tleLine2": lines[2],
                            "epochIso": now_iso,
                            "description": desc,
                            "provenance": "LIVE",
                            "source": "CelesTrak GP/TLE API",
                        }
                    )
        if items:
            result = {"items": items, "provenance": "LIVE", "source": "CelesTrak Live TLE"}
            api_cache.set("celestrak:tle", result, ttl=settings.api_cache_ttl_seconds)
            return result
    except Exception as exc:
        logger.warning("CelesTrak fetch failed: %s", exc)

    return {
        "items": FALLBACK_SATELLITES,
        "provenance": "CACHED",
        "source": "Bundled CelesTrak Reference Snapshot (Offline Fallback)",
    }
