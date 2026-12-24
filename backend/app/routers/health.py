from fastapi import APIRouter
from datetime import datetime, timezone
from app.config import get_settings
from app.database import check_db_connection

router = APIRouter(prefix="/api", tags=["health"])


@router.get("/health")
def health_check():
    settings = get_settings()
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "gemini_configured": bool(settings.gemini_api_key),
        "nasa_configured": bool(settings.nasa_api_key and settings.nasa_api_key != "DEMO_KEY"),
        "database_connected": check_db_connection(),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
