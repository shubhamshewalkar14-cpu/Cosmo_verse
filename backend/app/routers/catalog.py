from fastapi import APIRouter, HTTPException
from app.data.catalog import CELESTIAL_OBJECTS, EVENTS, MISSIONS

router = APIRouter(prefix="/api", tags=["catalog"])


@router.get("/celestial")
def list_celestial_objects():
    return {"items": CELESTIAL_OBJECTS, "provenance": "HISTORICAL"}


@router.get("/celestial/{object_id}")
def get_celestial_object(object_id: str):
    for obj in CELESTIAL_OBJECTS:
        if obj["id"] == object_id:
            return obj
    raise HTTPException(status_code=404, detail="Celestial object not found")


@router.get("/missions")
def list_missions():
    return {"items": MISSIONS, "provenance": "HISTORICAL"}


@router.get("/events")
def list_events():
    return {"items": EVENTS, "provenance": "HISTORICAL"}
