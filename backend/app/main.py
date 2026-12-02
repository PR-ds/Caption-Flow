from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.routers import (
    admin,
    ai,
    auth,
    dashboard,
    documents,
    notifications,
    projects,
    search,
    tasks,
    team,
)
from app.seed import seed_workspace

settings = get_settings()


_db_initialized = False


def ensure_db_initialized() -> None:
    global _db_initialized
    if _db_initialized:
        return
    Base.metadata.create_all(bind=engine)
    if settings.SEED_ON_STARTUP:
        db = SessionLocal()
        try:
            seed_workspace(db)
        finally:
            db.close()
    _db_initialized = True


@asynccontextmanager
async def lifespan(app: FastAPI):
    ensure_db_initialized()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version="2.0.0",
    description=(
        "Enterprise AI-powered SaaS API for projects, tasks, Kanban workflows, "
        "document management, team collaboration, and AI copilot assistance."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if settings.CORS_ORIGINS else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def init_db_middleware(request: Request, call_next):
    ensure_db_initialized()
    return await call_next(request)


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected internal error occurred.", "type": type(exc).__name__},
    )


@app.get("/", tags=["Health"])
def root():
    return {
        "service": settings.APP_NAME,
        "status": "ok",
        "version": "2.0.0",
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health", tags=["Health"])
def health_check():
    return {"status": "healthy", "service": settings.APP_NAME, "version": "2.0.0"}


for router in (
    auth.router,
    dashboard.router,
    projects.router,
    tasks.router,
    ai.router,
    documents.router,
    team.router,
    notifications.router,
    search.router,
    admin.router,
):
    app.include_router(router, prefix=settings.API_V1_PREFIX)
