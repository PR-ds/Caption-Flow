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


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    if settings.SEED_ON_STARTUP:
        db = SessionLocal()
        try:
            seed_workspace(db)
        finally:
            db.close()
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


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected internal error occurred.", "type": type(exc).__name__},
    )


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
