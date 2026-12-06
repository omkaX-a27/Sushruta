import re
import time
from contextlib import asynccontextmanager
from typing import AsyncIterator
from uuid import uuid4

from fastapi import FastAPI, Request, Response
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_v1_router
from app.api.routes.health import router as health_router
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging, get_logger, request_id_ctx

_REQUEST_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{1,64}$")


def _resolve_request_id(raw_header: str | None) -> str:
    if raw_header:
        cleaned = raw_header.strip()
        if _REQUEST_ID_PATTERN.fullmatch(cleaned):
            return cleaned
    return str(uuid4())


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    logger = get_logger("sushruta.lifecycle")
    logger.info(
        "Starting Sushruta AI backend",
        extra={
            "extra_fields": {
                "version": settings.app_version,
                "environment": settings.app_env,
                "llm_backend": settings.llm_backend,
                "asr_provider": settings.asr_provider,
                "tts_provider": settings.tts_provider,
            }
        },
    )
    yield
    logger.info("Shutting down Sushruta AI backend")


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(
        service_name=settings.app_name,
        environment=settings.app_env,
        log_level=settings.log_level,
        log_format=settings.log_format,
    )

    openapi_tags = [
        {
            "name": "Health",
            "description": "Service liveness and modular adapter readiness checks.",
        },
        {
            "name": "Companion",
            "description": (
                "Privacy-first emotional wellbeing conversation, voice transcription, "
                "speech synthesis, and verified care discovery endpoints."
            ),
        },
    ]

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Independent, privacy-first AI backend foundation for Sushruta. "
            "Built with modular adapters for self-hosted ASR, NLP, LLM inference, "
            "TTS, conversation memory, clinical safety boundaries, and healthcare discovery."
        ),
        openapi_tags=openapi_tags,
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization", "X-Request-ID"],
    )

    access_logger = get_logger("sushruta.http")

    @app.middleware("http")
    async def request_context_middleware(
        request: Request, call_next
    ) -> Response:
        req_id = _resolve_request_id(request.headers.get("X-Request-ID"))
        token = request_id_ctx.set(req_id)
        started = time.perf_counter()
        status_code = 500
        try:
            response = await call_next(request)
            status_code = response.status_code
            response.headers["X-Request-ID"] = req_id
            return response
        finally:
            duration_ms = round((time.perf_counter() - started) * 1000, 2)
            access_logger.info(
                "HTTP request completed",
                extra={
                    "extra_fields": {
                        "method": request.method,
                        "path": request.url.path,
                        "status_code": status_code,
                        "duration_ms": duration_ms,
                        "request_id": req_id,
                    }
                },
            )
            request_id_ctx.reset(token)

    register_exception_handlers(app)

    # Root liveness route (/health) plus versioned API routes (/api/v1/*)
    app.include_router(health_router)
    app.include_router(api_v1_router, prefix=settings.api_v1_prefix)

    return app


app = create_app()
