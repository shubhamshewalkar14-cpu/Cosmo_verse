from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from app.services.exoplanet_service import exoplanet_store

router = APIRouter(prefix="/api/exoplanets", tags=["exoplanets"])


@router.get("")
async def list_exoplanets(
    page: int = Query(1, ge=1),
    limit: int = Query(24, ge=1, le=60),
    search: str = Query(""),
    method: str = Query("All"),
    planet_class: str = Query("All"),
    year_min: Optional[int] = Query(None),
    year_max: Optional[int] = Query(None),
    sort_by: str = Query("disc_year"),
    sort_dir: str = Query("desc"),
):
    if exoplanet_store.provenance != "LIVE" and len(exoplanet_store.items) < 50:
        await exoplanet_store.sync_from_nasa(force=False)
    return exoplanet_store.query(
        page=page,
        limit=limit,
        search=search,
        method=method,
        planet_class=planet_class,
        year_min=year_min,
        year_max=year_max,
        sort_by=sort_by,
        sort_dir=sort_dir,
    )


@router.get("/meta")
async def exoplanet_meta():
    return exoplanet_store.meta()


@router.post("/sync")
async def sync_exoplanets():
    return await exoplanet_store.sync_from_nasa(force=True)


@router.get("/{planet_id}")
async def get_exoplanet(planet_id: str):
    item = exoplanet_store.get_by_id(planet_id)
    if not item:
        raise HTTPException(status_code=404, detail="Exoplanet not found in loaded catalog")
    return item
