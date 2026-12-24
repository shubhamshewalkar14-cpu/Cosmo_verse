"""CelesTrak orbital element (TLE/GP) fetcher with caching and fallback."""

import asyncio
import calendar
from datetime import datetime, timedelta, timezone
import re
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


def tle_epoch(line1: str) -> datetime:
    """CelesTrak TLE columns 19–32: UTC year and fractional day of year."""
    field = line1[18:32]
    if not line1.startswith("1 ") or not re.fullmatch(r"\d{5}\.\d{8}", field):
        raise ValueError("Malformed TLE epoch")
    yy, day = int(field[:2]), int(field[2:5])
    year = yy + (1900 if yy >= 57 else 2000)
    if day > 365 + calendar.isleap(year):
        raise ValueError("Invalid day of year")
    # Day 000 denotes the previous December 31. One 1e-8 day unit = 864 µs.
    return datetime(year, 1, 1, tzinfo=timezone.utc) + timedelta(
        days=day - 1, microseconds=int(field[6:]) * 864
    )


async def _fetch_one(client: httpx.AsyncClient, norad: str) -> dict | None:
    sid, cat, operator, desc = TRACKED_NORAD[norad]
    try:
        async with asyncio.timeout(3.5):
            response = await client.get(
                f"https://celestrak.org/NORAD/elements/gp.php?CATNR={norad}&FORMAT=TLE"
            )
        response.raise_for_status()
        name, first, second = [s.strip() for s in response.text.splitlines() if s.strip()]
        if not first.startswith(f"1 {norad}") or not second.startswith(f"2 {norad}"):
            raise ValueError("Unexpected catalog number")
        if len(first) != 69 or len(second) != 69:
            raise ValueError("Truncated orbital elements")
        return {
            "id": sid, "name": name, "noradId": norad, "category": cat,
            "operator": operator, "description": desc,
            "tleLine1": first, "tleLine2": second,
            "epochIso": tle_epoch(first).isoformat(),
            "downloadedAt": datetime.now(timezone.utc).isoformat(),
            "provenance": "LIVE", "source": "CelesTrak GP/TLE API",
        }
    except (httpx.HTTPError, TimeoutError, ValueError) as exc:
        logger.warning("CelesTrak %s: %s", norad, exc)
        return None


async def fetch_celestrak_tle() -> dict:
    cached = api_cache.get("celestrak:tle")
    if cached:
        if cached["provenance"] == "OFFLINE":
            return cached
        return {**cached, "provenance": "CACHED", "source": "CelesTrak (server cache)",
                "items": [{**sat, "provenance": "CACHED"} for sat in cached["items"]]}

    async with httpx.AsyncClient(timeout=3.5) as client:
        results = await asyncio.gather(*(_fetch_one(client, n) for n in TRACKED_NORAD))
    items = [sat for sat in results if sat]
    if items:
        result = {"items": items, "provenance": "LIVE", "source": "CelesTrak GP/TLE API"}
        api_cache.set("celestrak:tle", result, ttl=get_settings().api_cache_ttl_seconds)
    else:
        result = {"items": FALLBACK_SATELLITES, "provenance": "OFFLINE",
                  "source": "Bundled demonstration elements (offline)"}
        api_cache.set("celestrak:tle", result, ttl=60)
    return result
