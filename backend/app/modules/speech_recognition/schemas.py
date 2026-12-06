from typing import Literal, Optional
from pydantic import BaseModel, Field


class ASRCapabilities(BaseModel):
    """Metadata describing an ASR provider's language, license, and hardware profile."""

    provider: str
    license: str
    supports_language_detection: bool
    supported_languages: list[str] = Field(default_factory=list)
    device: str = "cpu"
    requires_local_model_path: bool = True
    model_ready: bool = False


class TranscriptionResult(BaseModel):
    """Structured speech-to-text result returned by ASR providers and service."""

    transcript: str
    detected_language: str
    language_probability: Optional[float] = None
    duration_seconds: Optional[float] = None
    processing_duration_ms: float = 0.0
    provider: str
    fallback_used: bool = False
    status: Literal["transcribed", "stub"]
