from abc import ABC, abstractmethod
from pathlib import Path
from typing import Optional

from app.core.exceptions import ModelLoadException, ModuleNotConfiguredException
from app.modules.speech_recognition.schemas import ASRCapabilities, TranscriptionResult


class BaseASRProvider(ABC):
    """Abstract interface allowing independent, hot-swappable local ASR models."""

    provider_name: str
    license_name: str
    supports_language_detection: bool
    supported_languages: tuple[str, ...]
    requires_local_model_path: bool = True

    @abstractmethod
    async def transcribe(
        self,
        *,
        audio_bytes: bytes,
        filename: str,
        content_type: Optional[str],
        language_hint: str,
    ) -> TranscriptionResult:
        """Transcribe validated audio bytes strictly offline/locally."""

    @abstractmethod
    def is_available(self) -> bool:
        """Return True if local model files exist and adapter can be invoked."""

    @abstractmethod
    def capabilities(self) -> ASRCapabilities:
        """Return structured capability metadata for health/readiness endpoints."""

    def supports_language(self, language_code: str) -> bool:
        if language_code == "auto":
            return self.supports_language_detection
        return language_code in self.supported_languages

    def validate_local_model_path(
        self,
        raw_path: Optional[str],
        *,
        required_files: tuple[str, ...] = (),
    ) -> Path:
        """Resolve and verify a pre-downloaded local model path (never auto-downloads)."""
        if not raw_path or not raw_path.strip():
            raise ModuleNotConfiguredException(
                "speech_recognition",
                f"Local ASR model path is not configured for provider '{self.provider_name}'. "
                "Set ASR_MODEL_PATH (or ASR_FALLBACK_MODEL_PATH) to a pre-downloaded local model directory.",
            )

        resolved = Path(raw_path.strip()).expanduser().resolve()
        if not resolved.exists():
            raise ModelLoadException(
                "speech_recognition",
                self.provider_name,
                "Configured local model path does not exist on disk.",
            )
        if required_files:
            if not resolved.is_dir():
                raise ModelLoadException(
                    "speech_recognition",
                    self.provider_name,
                    "Configured local model path must be a directory containing model files.",
                )
            missing = [f for f in required_files if not (resolved / f).is_file()]
            if missing:
                raise ModelLoadException(
                    "speech_recognition",
                    self.provider_name,
                    f"Local model directory is missing required files: {', '.join(missing)}.",
                )
        return resolved


def resolve_device(requested_device: str) -> str:
    """Select CPU/CUDA/MPS safely without failing if torch is absent during static checks."""
    normalized = (requested_device or "auto").strip().lower()
    if normalized != "auto":
        return normalized
    try:
        import torch  # type: ignore

        if torch.cuda.is_available():
            return "cuda"
        mps_backend = getattr(getattr(torch, "backends", None), "mps", None)
        if mps_backend and mps_backend.is_available():
            return "mps"
    except ImportError:
        pass
    return "cpu"


def resolve_compute_type(requested_compute_type: str, device: str) -> str:
    normalized = (requested_compute_type or "auto").strip().lower()
    if normalized != "auto":
        return normalized
    return "float16" if device == "cuda" else "int8"
