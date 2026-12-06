import time
from typing import Optional

from app.core.config import Settings
from app.core.exceptions import (
    ModelLoadException,
    ModuleNotConfiguredException,
    UnsupportedLanguageException,
)
from app.core.logging import get_logger
from app.modules.speech_recognition.adapters import (
    FasterWhisperAdapter,
    IndicConformerAdapter,
    IndicTranscribeAdapter,
    LocalStubASRAdapter,
)
from app.modules.speech_recognition.audio_utils import (
    ALLOWED_AUDIO_TYPES,
    DEFAULT_MAX_AUDIO_BYTES,
    validate_audio_upload,
)
from app.modules.speech_recognition.base import BaseASRProvider
from app.modules.speech_recognition.languages import normalize_language_code
from app.modules.speech_recognition.schemas import ASRCapabilities, TranscriptionResult

logger = get_logger("sushruta.modules.speech_recognition")

MAX_AUDIO_BYTES = DEFAULT_MAX_AUDIO_BYTES


def build_asr_provider(
    provider_name: str,
    *,
    settings: Settings,
    model_path: Optional[str],
) -> Optional[BaseASRProvider]:
    """Instantiate an independent ASR provider adapter by name."""
    normalized = (provider_name or "unconfigured").strip().lower()

    if normalized in {"unconfigured", "none", ""}:
        return None
    if normalized == "local_stub":
        return LocalStubASRAdapter(model_name=settings.asr_model_name)
    if normalized == "indic_conformer":
        return IndicConformerAdapter(
            model_path=model_path,
            device=settings.asr_device,
            decoding_strategy=settings.asr_decoding_strategy,
        )
    if normalized == "indic_transcribe":
        return IndicTranscribeAdapter(
            model_path=model_path,
            variant=settings.asr_indic_transcribe_variant,
            device=settings.asr_device,
        )
    if normalized == "faster_whisper":
        return FasterWhisperAdapter(
            model_path=model_path,
            device=settings.asr_device,
            compute_type=settings.asr_compute_type,
            cpu_threads=settings.asr_cpu_threads,
        )

    raise ModuleNotConfiguredException(
        "speech_recognition",
        f"Unknown ASR provider '{normalized}'. Allowed values: unconfigured, local_stub, "
        "indic_conformer, indic_transcribe, faster_whisper.",
    )


class SpeechRecognitionService:
    """
    Modular offline ASR orchestrator with configurable primary and fallback adapters.

    Never sends audio to external APIs and never stores uploaded audio permanently.
    """

    def __init__(
        self,
        settings: Settings,
        *,
        primary_adapter: Optional[BaseASRProvider] = None,
        fallback_adapter: Optional[BaseASRProvider] = None,
    ) -> None:
        self.settings = settings
        self.provider = settings.asr_provider.strip().lower()
        self.model_name = settings.asr_model_name
        self.max_audio_bytes = settings.asr_max_audio_mb * 1024 * 1024

        self.primary_adapter = (
            primary_adapter
            if primary_adapter is not None
            else build_asr_provider(
                self.provider,
                settings=settings,
                model_path=settings.asr_model_path,
            )
        )
        self.fallback_adapter = (
            fallback_adapter
            if fallback_adapter is not None
            else build_asr_provider(
                settings.asr_fallback_provider,
                settings=settings,
                model_path=settings.asr_fallback_model_path,
            )
        )

    def capabilities(self) -> Optional[ASRCapabilities]:
        if self.primary_adapter is None:
            return None
        return self.primary_adapter.capabilities()

    async def transcribe(
        self,
        *,
        audio_bytes: bytes,
        filename: str,
        content_type: Optional[str] = None,
        language_hint: Optional[str] = "auto",
    ) -> TranscriptionResult:
        started = time.perf_counter()

        safe_filename = validate_audio_upload(
            audio_bytes=audio_bytes,
            filename=filename,
            content_type=content_type,
            max_audio_bytes=self.max_audio_bytes,
        )
        normalized_lang = normalize_language_code(language_hint)

        if self.primary_adapter is None:
            raise ModuleNotConfiguredException(
                "speech_recognition",
                f"ASR_PROVIDER is '{self.provider}'. Set ASR_PROVIDER to "
                "'indic_conformer', 'indic_transcribe', or 'faster_whisper' with a local "
                "ASR_MODEL_PATH, or set ASR_PROVIDER=local_stub for interface testing.",
            )

        try:
            result = await self.primary_adapter.transcribe(
                audio_bytes=audio_bytes,
                filename=safe_filename,
                content_type=content_type,
                language_hint=normalized_lang,
            )
            if result.processing_duration_ms <= 0:
                result.processing_duration_ms = round(
                    (time.perf_counter() - started) * 1000, 2
                )
            return result
        except (UnsupportedLanguageException, ModelLoadException, ModuleNotConfiguredException) as primary_err:
            if (
                self.fallback_adapter is not None
                and self.fallback_adapter.supports_language(normalized_lang)
            ):
                logger.warning(
                    "Primary ASR adapter unavailable or unsupported for request; routing to fallback",
                    extra={
                        "extra_fields": {
                            "primary_provider": self.primary_adapter.provider_name,
                            "fallback_provider": self.fallback_adapter.provider_name,
                            "reason": primary_err.code,
                        }
                    },
                )
                fallback_result = await self.fallback_adapter.transcribe(
                    audio_bytes=audio_bytes,
                    filename=safe_filename,
                    content_type=content_type,
                    language_hint=normalized_lang,
                )
                fallback_result.fallback_used = True
                if fallback_result.processing_duration_ms <= 0:
                    fallback_result.processing_duration_ms = round(
                        (time.perf_counter() - started) * 1000, 2
                    )
                return fallback_result
            raise
