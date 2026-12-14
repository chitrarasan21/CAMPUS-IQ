from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .config import FRONTEND_ORIGIN
from .database import Base, SessionLocal, engine
from .routers import (
    admin_router,
    ai_router,
    assessments_router,
    auth_router,
    hackathons_router,
    modules_router,
    profile_router,
    resources_router,
    videos_router,
)
from .seed import seed_database, seed_videos_if_empty

app = FastAPI(
    title="CampusIQ API",
    description="CampusIQ – AI-Powered Campus & Career Growth Companion Backend",
    version="1.0.0",
)

app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db)
        seed_videos_if_empty(db)
    finally:
        db.close()


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "CampusIQ API"}


app.include_router(auth_router.router)
app.include_router(profile_router.router)
app.include_router(modules_router.router)
app.include_router(assessments_router.router)
app.include_router(hackathons_router.router)
app.include_router(resources_router.router)
app.include_router(ai_router.router)
app.include_router(admin_router.router)
app.include_router(videos_router.router)

FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        candidate = FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(FRONTEND_DIST / "index.html"))
