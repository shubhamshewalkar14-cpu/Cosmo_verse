import time
from collections import defaultdict
from threading import Lock
from typing import Any, Dict, List, Optional, Tuple


class TTLCache:
    """Thread-safe in-memory TTL cache for external NASA/CelesTrak responses."""

    def __init__(self, default_ttl: int = 900) -> None:
        self.default_ttl = default_ttl
        self._store: Dict[str, Tuple[float, Any]] = {}
        self._lock = Lock()

    def get(self, key: str) -> Optional[Any]:
        with self._lock:
            entry = self._store.get(key)
            if not entry:
                return None
            expires_at, value = entry
            if time.time() > expires_at:
                del self._store[key]
                return None
            return value

    def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        with self._lock:
            self._store[key] = (time.time() + (ttl or self.default_ttl), value)


class SimpleRateLimiter:
    """Sliding-window per-client IP rate limiter."""

    def __init__(self, max_requests_per_min: int = 60) -> None:
        self.max_requests = max_requests_per_min
        self._hits: Dict[str, List[float]] = defaultdict(list)
        self._lock = Lock()

    def allow(self, client_key: str) -> bool:
        now = time.time()
        cutoff = now - 60.0
        with self._lock:
            recent = [t for t in self._hits[client_key] if t > cutoff]
            if len(recent) >= self.max_requests:
                self._hits[client_key] = recent
                return False
            recent.append(now)
            self._hits[client_key] = recent
            return True


api_cache = TTLCache()
rate_limiter = SimpleRateLimiter()
