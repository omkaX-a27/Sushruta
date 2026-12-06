from typing import Any, Dict, Optional
from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.logging import get_logger, request_id_ctx

logger = get_logger("sushruta.exceptions")


class SushrutaBaseException(Exception):
    """Base application exception mapped to standardized JSON error payloads."""

    def __init__(
        self,
        message: str,
        *,
        code: str = "INTERNAL_ERROR",
        status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR,
        details: Optional[Dict[str, Any]] = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.code = code
        self.status_code = status_code
        self.details = details or {}


class ValidationException(SushrutaBaseException):
    def __init__(self, message: str, details: Optional[Dict[str, Any]] = None) -> None:
        super().__init__(
            message,
            code="VALIDATION_ERROR",
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            details=details,
        )


class ResourceNotFoundException(SushrutaBaseException):
    def __init__(self, message: str, details: Optional[Dict[str, Any]] = None) -> None:
        super().__init__(
            message,
            code="NOT_FOUND",
            status_code=status.HTTP_404_NOT_FOUND,
            details=details,
        )


class ModuleNotConfiguredException(SushrutaBaseException):
    def __init__(self, module_name: str, reason: str) -> None:
        super().__init__(
            f"Module '{module_name}' is not configured for live execution: {reason}",
            code="MODULE_NOT_CONFIGURED",
            status_code=status.HTTP_501_NOT_IMPLEMENTED,
            details={"module": module_name, "reason": reason},
        )


class UnsupportedLanguageException(SushrutaBaseException):
    def __init__(
        self,
        language: str,
        *,
        provider: str,
        supported_languages: list[str],
        reason: Optional[str] = None,
    ) -> None:
        msg = reason or f"Language '{language}' is not supported by provider '{provider}'."
        super().__init__(
            msg,
            code="UNSUPPORTED_LANGUAGE",
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            details={
                "language": language,
                "provider": provider,
                "supported_languages": supported_languages,
            },
        )


class ModelLoadException(SushrutaBaseException):
    def __init__(self, module_name: str, provider: str, reason: str) -> None:
        super().__init__(
            f"Unable to load local model for '{module_name}' ({provider}): {reason}",
            code="MODEL_LOAD_ERROR",
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            details={"module": module_name, "provider": provider},
        )


def _error_payload(
    *,
    code: str,
    message: str,
    details: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    return {
        "success": False,
        "request_id": request_id_ctx.get(),
        "error": {
            "code": code,
            "message": message,
            "details": details or {},
        },
    }


def register_exception_handlers(app: FastAPI) -> None:
    """Register global exception handlers for clean, predictable API error responses."""

    @app.exception_handler(SushrutaBaseException)
    async def handle_sushruta_exception(
        _request: Request, exc: SushrutaBaseException
    ) -> JSONResponse:
        logger.warning(
            exc.message,
            extra={"extra_fields": {"error_code": exc.code, "details": exc.details}},
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_payload(
                code=exc.code,
                message=exc.message,
                details=exc.details,
            ),
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        sanitized_errors = [
            {
                "loc": list(err.get("loc", ())),
                "msg": str(err.get("msg", "Invalid value")),
                "type": str(err.get("type", "value_error")),
            }
            for err in exc.errors()
        ]
        logger.warning(
            "Request validation failed",
            extra={"extra_fields": {"errors": sanitized_errors}},
        )
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content=_error_payload(
                code="REQUEST_VALIDATION_ERROR",
                message="One or more request fields failed validation.",
                details={"validation_errors": sanitized_errors},
            ),
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(
        _request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=_error_payload(
                code="HTTP_ERROR",
                message=str(exc.detail),
            ),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_exception(
        _request: Request, exc: Exception
    ) -> JSONResponse:
        logger.exception("Unhandled server exception", exc_info=exc)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=_error_payload(
                code="INTERNAL_SERVER_ERROR",
                message="An unexpected internal error occurred.",
            ),
        )
