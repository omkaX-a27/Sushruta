from datetime import datetime, timezone
from typing import Any, Dict, Generic, Literal, Optional, TypeVar
from pydantic import BaseModel, Field

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    """Standardized API envelope for successful JSON responses."""

    success: bool = Field(default=True)
    request_id: str = Field(default="-")
    timestamp: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
    data: T


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: Dict[str, Any] = Field(default_factory=dict)


class ErrorResponse(BaseModel):
    success: bool = Field(default=False)
    request_id: str = Field(default="-")
    error: ErrorDetail


class ModuleReadiness(BaseModel):
    name: str
    status: Literal["ready", "stub", "unconfigured"]
    provider: str
    detail: str


class HealthStatus(BaseModel):
    status: Literal["ok", "degraded"]
    service: str
    version: str
    environment: str
    timestamp: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
    modules: Dict[str, ModuleReadiness] = Field(default_factory=dict)
