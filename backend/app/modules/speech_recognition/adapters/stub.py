import time
from typing import Optional

from app.modules.speech_recognition.base import BaseASRProvider
from app.modules.speech_recognition.languages import (
    FASTER_WHISPER_SUPPORTED_LANGUAGES,
    IN_22_LANGUAGES,
)
from app.modules.speech_recognition.schemas import ASRCapabilities, TranscriptionResult


class LocalStubASRAdapter(BaseASRProvider):
    """Deterministic interface-testing stub with zero model weights or network calls."""

    provider_name = "local_stub"
    license_name = "N/A (interface stub)"
    supports_language_detection = True
    supported_languages = tuple(
        sorted(set(IN_22_LANGUAGES) | set(FASTER_WHISPER_SUPPORTED_LANGUAGES))
    )
    requires_local_model_path = False

    def __init__(self, model_name: str = "indic-stub") -> None:
        self.model_name = model_name

    def is_available(self) -> bool:
        return True

    def capabilities(self) -> ASRCapabilities:
        return ASRCapabilities(
            provider=self.provider_name,
            license=self.license_name,
            supports_language_detection=self.supports_language_detection,
            supported_languages=list(self.supported_languages),
            device="cpu",
            requires_local_model_path=False,
            model_ready=True,
        )

    async def transcribe(
        self,
        *,
        audio_bytes: bytes,
        filename: str,
        content_type: Optional[str],
        language_hint: str,
    ) -> TranscriptionResult:
        started = time.perf_counter()
        resolved_lang = "en" if language_hint == "auto" else language_hint
        elapsed_ms = round((time.perf_counter() - started) * 1000, 2)
        return TranscriptionResult(
            transcript=f"[ASR stub transcript for '{filename}' ({len(audio_bytes)} bytes)]",
            detected_language=resolved_lang,
            language_probability=1.0 if language_hint == "auto" else None,
            duration_seconds=None,
            processing_duration_ms=elapsed_ms,
            provider=f"local_stub:{self.model_name}",
            fallback_used=False,
            status="stub",
        )
