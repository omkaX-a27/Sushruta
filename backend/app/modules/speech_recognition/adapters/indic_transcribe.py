import asyncio
import threading
import time
from typing import Any, Optional

from app.core.exceptions import (
    ModelLoadException,
    UnsupportedLanguageException,
    ValidationException,
)
from app.core.logging import get_logger
from app.modules.speech_recognition.audio_utils import (
    extract_safe_extension,
    transient_audio_file,
)
from app.modules.speech_recognition.base import BaseASRProvider, resolve_device
from app.modules.speech_recognition.languages import (
    INDIC_TRANSCRIBE_CORE_LANGUAGES,
    INDIC_TRANSCRIBE_FLEX_LANGUAGES,
)
from app.modules.speech_recognition.schemas import ASRCapabilities, TranscriptionResult

logger = get_logger("sushruta.asr.indic_transcribe")


class IndicTranscribeAdapter(BaseASRProvider):
    """
    Local offline adapter for AI4Bharat / Bodhan AI Indic-Transcribe (Core / Flex).

    Governed by the Indic Open Model License (attribution required in product notices).
    Supports 25 (core) or 27 (flex) languages including Indian English and code-mixed speech.
    """

    provider_name = "indic_transcribe"
    license_name = "Indic Open Model License v1.0 (attribution required)"
    supports_language_detection = False
    requires_local_model_path = True

    def __init__(
        self,
        *,
        model_path: Optional[str],
        variant: str = "flex",
        device: str = "auto",
    ) -> None:
        self.model_path = model_path
        self.variant = variant.lower()
        self.requested_device = device
        self.supported_languages = (
            INDIC_TRANSCRIBE_CORE_LANGUAGES
            if self.variant == "core"
            else INDIC_TRANSCRIBE_FLEX_LANGUAGES
        )
        self._pipeline: Any = None
        self._loaded_device: Optional[str] = None
        self._lock = threading.Lock()

    def is_available(self) -> bool:
        try:
            self.validate_local_model_path(
                self.model_path, required_files=("config.json",)
            )
            return True
        except Exception:
            return False

    def capabilities(self) -> ASRCapabilities:
        return ASRCapabilities(
            provider=self.provider_name,
            license=self.license_name,
            supports_language_detection=self.supports_language_detection,
            supported_languages=list(self.supported_languages),
            device=resolve_device(self.requested_device),
            requires_local_model_path=True,
            model_ready=self.is_available(),
        )

    def _ensure_pipeline_loaded(self) -> tuple[Any, str]:
        if self._pipeline is not None and self._loaded_device is not None:
            return self._pipeline, self._loaded_device

        with self._lock:
            if self._pipeline is not None and self._loaded_device is not None:
                return self._pipeline, self._loaded_device

            local_dir = self.validate_local_model_path(
                self.model_path, required_files=("config.json",)
            )
            device = resolve_device(self.requested_device)

            try:
                import torch  # type: ignore
                from transformers import pipeline  # type: ignore
            except ImportError as exc:
                raise ModelLoadException(
                    "speech_recognition",
                    self.provider_name,
                    f"Missing optional ASR dependency '{exc.name}'.",
                ) from exc

            device_index = 0 if device == "cuda" else -1
            torch_dtype = torch.float16 if device == "cuda" else torch.float32

            try:
                asr_pipe = pipeline(
                    "automatic-speech-recognition",
                    model=str(local_dir),
                    torch_dtype=torch_dtype,
                    device=device_index,
                    model_kwargs={"local_files_only": True},
                )
            except Exception as exc:
                logger.error(
                    "Failed to initialize Indic-Transcribe local pipeline",
                    extra={"extra_fields": {"error_type": type(exc).__name__}},
                )
                raise ModelLoadException(
                    "speech_recognition",
                    self.provider_name,
                    "Unable to load Indic-Transcribe weights from the configured local directory.",
                ) from exc

            self._pipeline = asr_pipe
            self._loaded_device = device
            return asr_pipe, device

    def _transcribe_sync(
        self, *, audio_bytes: bytes, filename: str, language_code: str
    ) -> TranscriptionResult:
        started = time.perf_counter()
        asr_pipe, _ = self._ensure_pipeline_loaded()

        ext = extract_safe_extension(filename)
        with transient_audio_file(audio_bytes, extension=ext) as temp_path:
            try:
                output = asr_pipe(
                    str(temp_path),
                    generate_kwargs={"language": language_code} if language_code != "auto" else None,
                )
            except Exception as exc:
                raise ValidationException(
                    "Uploaded audio could not be processed by Indic-Transcribe."
                ) from exc

        text = str((output or {}).get("text", "")).strip()
        elapsed_ms = round((time.perf_counter() - started) * 1000, 2)

        return TranscriptionResult(
            transcript=text,
            detected_language=language_code,
            language_probability=None,
            duration_seconds=None,
            processing_duration_ms=elapsed_ms,
            provider=f"{self.provider_name}:{self.variant}",
            fallback_used=False,
            status="transcribed",
        )

    async def transcribe(
        self,
        *,
        audio_bytes: bytes,
        filename: str,
        content_type: Optional[str],
        language_hint: str,
    ) -> TranscriptionResult:
        if language_hint == "auto":
            raise UnsupportedLanguageException(
                "auto",
                provider=self.provider_name,
                supported_languages=list(self.supported_languages),
                reason=(
                    "Indic-Transcribe requires an explicit language code "
                    "or an automatic-detection fallback provider."
                ),
            )
        if not self.supports_language(language_hint):
            raise UnsupportedLanguageException(
                language_hint,
                provider=self.provider_name,
                supported_languages=list(self.supported_languages),
            )

        return await asyncio.to_thread(
            self._transcribe_sync,
            audio_bytes=audio_bytes,
            filename=filename,
            language_code=language_hint,
        )
