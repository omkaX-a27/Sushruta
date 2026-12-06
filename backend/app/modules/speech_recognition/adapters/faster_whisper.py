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
from app.modules.speech_recognition.base import (
    BaseASRProvider,
    resolve_compute_type,
    resolve_device,
)
from app.modules.speech_recognition.languages import FASTER_WHISPER_SUPPORTED_LANGUAGES
from app.modules.speech_recognition.schemas import ASRCapabilities, TranscriptionResult

logger = get_logger("sushruta.asr.faster_whisper")


class FasterWhisperAdapter(BaseASRProvider):
    """
    Local offline adapter for SYSTRAN/faster-whisper (MIT License).

    Supports automatic language detection and English + major Indian languages.
    Serves either as standalone ASR or fallback for unsupported primary requests.
    """

    provider_name = "faster_whisper"
    license_name = "MIT"
    supports_language_detection = True
    supported_languages = FASTER_WHISPER_SUPPORTED_LANGUAGES
    requires_local_model_path = True

    _REQUIRED_FILES = ("model.bin", "config.json")

    def __init__(
        self,
        *,
        model_path: Optional[str],
        device: str = "auto",
        compute_type: str = "auto",
        cpu_threads: int = 0,
    ) -> None:
        self.model_path = model_path
        self.requested_device = device
        self.requested_compute_type = compute_type
        self.cpu_threads = cpu_threads
        self._model: Any = None
        self._loaded_device: Optional[str] = None
        self._lock = threading.Lock()

    def is_available(self) -> bool:
        try:
            self.validate_local_model_path(
                self.model_path, required_files=self._REQUIRED_FILES
            )
            return True
        except Exception:
            return False

    def capabilities(self) -> ASRCapabilities:
        device = resolve_device(self.requested_device)
        return ASRCapabilities(
            provider=self.provider_name,
            license=self.license_name,
            supports_language_detection=self.supports_language_detection,
            supported_languages=list(self.supported_languages),
            device=device,
            requires_local_model_path=True,
            model_ready=self.is_available(),
        )

    def _ensure_model_loaded(self) -> tuple[Any, str]:
        if self._model is not None and self._loaded_device is not None:
            return self._model, self._loaded_device

        with self._lock:
            if self._model is not None and self._loaded_device is not None:
                return self._model, self._loaded_device

            local_dir = self.validate_local_model_path(
                self.model_path, required_files=self._REQUIRED_FILES
            )
            device = resolve_device(self.requested_device)
            # CTranslate2 uses 'cpu' or 'cuda'; map 'mps' safely to 'cpu'
            ct2_device = "cuda" if device == "cuda" else "cpu"
            compute_type = resolve_compute_type(
                self.requested_compute_type, ct2_device
            )

            try:
                from faster_whisper import WhisperModel  # type: ignore
            except ImportError as exc:
                raise ModelLoadException(
                    "speech_recognition",
                    self.provider_name,
                    f"Missing optional ASR dependency '{exc.name}'.",
                ) from exc

            try:
                model = WhisperModel(
                    str(local_dir),
                    device=ct2_device,
                    compute_type=compute_type,
                    cpu_threads=self.cpu_threads,
                    local_files_only=True,
                )
            except Exception as exc:
                logger.error(
                    "Failed to initialize Faster-Whisper local model",
                    extra={"extra_fields": {"error_type": type(exc).__name__}},
                )
                raise ModelLoadException(
                    "speech_recognition",
                    self.provider_name,
                    "Unable to load Faster-Whisper model files from the configured local directory.",
                ) from exc

            self._model = model
            self._loaded_device = ct2_device
            return model, ct2_device

    def _transcribe_sync(
        self, *, audio_bytes: bytes, filename: str, language_hint: str
    ) -> TranscriptionResult:
        started = time.perf_counter()
        model, _ = self._ensure_model_loaded()

        ext = extract_safe_extension(filename)
        explicit_lang = None if language_hint == "auto" else language_hint

        with transient_audio_file(audio_bytes, extension=ext) as temp_path:
            try:
                segments, info = model.transcribe(
                    str(temp_path),
                    language=explicit_lang,
                    beam_size=5,
                )
                text = " ".join(
                    segment.text.strip() for segment in segments if segment.text
                ).strip()
            except Exception as exc:
                raise ValidationException(
                    "Uploaded audio could not be decoded for transcription."
                ) from exc

        detected_lang = getattr(info, "language", None) or explicit_lang or "unknown"
        lang_prob = getattr(info, "language_probability", None)
        audio_duration = getattr(info, "duration", None)
        elapsed_ms = round((time.perf_counter() - started) * 1000, 2)

        return TranscriptionResult(
            transcript=text,
            detected_language=str(detected_lang),
            language_probability=round(float(lang_prob), 4) if lang_prob is not None else None,
            duration_seconds=round(float(audio_duration), 3) if audio_duration is not None else None,
            processing_duration_ms=elapsed_ms,
            provider=self.provider_name,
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
        if language_hint != "auto" and not self.supports_language(language_hint):
            raise UnsupportedLanguageException(
                language_hint,
                provider=self.provider_name,
                supported_languages=list(self.supported_languages),
            )

        return await asyncio.to_thread(
            self._transcribe_sync,
            audio_bytes=audio_bytes,
            filename=filename,
            language_hint=language_hint,
        )
