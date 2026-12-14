from __future__ import annotations

from contextlib import asynccontextmanager
import json
import logging
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import (
    routes_analysis,
    routes_auth,
    routes_caretakers,
    routes_devices,
    routes_privacy,
    routes_recordings,
    routes_reports,
    routes_sos,
)
from app.config import get_settings
from app.db.postgres import postgres_bridge
from app.firebase.client import firebase_bridge
from app.services.rate_limiter import enforce_rate_limit

logging.basicConfig(
    level=logging.INFO,
    format='{"time":"%(asctime)s","level":"%(levelname)s","logger":"%(name)s","msg":%(message)s}',
)
logger = logging.getLogger("cardiosense.api")


def create_app() -> FastAPI:
    settings = get_settings()

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        fb_ready = firebase_bridge.init_if_configured()
        pg_ready = postgres_bridge.init_if_configured()
        logger.info(
            json.dumps({"event": "startup", "env": settings.app_env, "firestore_ready": fb_ready, "postgres_ready": pg_ready})
        )
        yield

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="CardioSense AI backend for chest-worn 3-electrode ECG (AD8232 + MPU6050 + ESP32-C3).",
        dependencies=[Depends(enforce_rate_limit)],
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list or ["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(routes_auth.router)
    app.include_router(routes_devices.router)
    app.include_router(routes_recordings.router)
    app.include_router(routes_analysis.router)
    app.include_router(routes_caretakers.router)
    app.include_router(routes_sos.router)
    app.include_router(routes_reports.router)
    app.include_router(routes_privacy.router)
    return app


app = create_app()
