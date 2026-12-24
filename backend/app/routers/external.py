from fastapi import APIRouter
from app.services.nasa_service import get_apod, get_neo_feed
from app.services.celestrak_service import fetch_celestrak_tle

router = APIRouter(prefix="/api", tags=["external"])


@router.get("/nasa/apod")
async def nasa_apod():
    return await get_apod()


@router.get("/nasa/neo")
async def nasa_neo():
    return await get_neo_feed()


@router.get("/satellites")
async def satellites():
    return await fetch_celestrak_tle()
