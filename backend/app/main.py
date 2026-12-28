import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.config import get_settings
from app.database import init_db
from app.cache import rate_limiter
from app.routers import health, catalog, external, assistant, user, exoplanets

settings = get_settings()
logging.basicConfig(level=getattr(logging, settings.log_level.upper(), logging.INFO))
# HTTPX info records include full request URLs (including NASA query credentials).
logging.getLogger("httpx").setLevel(logging.WARNING)
logger = logging.getLogger("cosmoverse")


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    logger.info("CosmoVerse API started (v%s)", settings.app_version)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Backend API for CosmoVerse – Virtual Space Explorer (NASA, CelesTrak, Gemini AI, PostgreSQL).",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)


@app.middleware("http")
async def apply_rate_limit(request: Request, call_next):
    if request.url.path.startswith("/api/"):
        client = request.client.host if request.client else "unknown"
        if not rate_limiter.allow(client):
            return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded. Please slow down."})
    return await call_next(request)


app.include_router(health.router)
app.include_router(catalog.router)
app.include_router(external.router)
app.include_router(exoplanets.router)
app.include_router(assistant.router)
# The local demo CRUD routes accept arbitrary user IDs, not authenticated
# identities. The public UI stores progress locally and needs none of them.
if not settings.public_deployment:
    app.include_router(user.router)


@app.get("/")
def root():
    return {"message": "CosmoVerse API is running", "docs": "/docs", "health": "/api/health"}
