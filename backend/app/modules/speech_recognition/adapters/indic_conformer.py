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
from app.modules.speech_recognition.languages import IN_22_LANGUAGES
from app.modules.speech_recognition.schemas import ASRCapabilities, TranscriptionResult

logger = get_logger("sushruta.asr.indic_conformer")

_TARGET_SAMPLE_RATE = 16000


class IndicConformerAdapter(BaseASRProvider):
    """
    Local offline adapter for AI4Bharat IndicConformer (MIT License).

    Supports all 22 scheduled Indian languages (IN-22). Does not perform
    automatic language identification natively; callers must specify a
    supported IN-22 language code or rely on a fallback provider.
    """

    provider_name = "indic_conformer"
    license_name = "MIT"
    supports_language_detection = False
    supported_languages = IN_22_LANGUAGES
    requires_local_model_path = True

    def __init__(
        self,
        *,
        model_path: Optional[str],
        device: str = "auto",
        decoding_strategy: str = "ctc",
    ) -> None:
        self.model_path = model_path
        self.requested_device = device
        self.decoding_strategy = decoding_strategy
        self._model: Any = None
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

    def _ensure_model_loaded(self) -> tuple[Any, str]:
        if self._model is not None and self._loaded_device is not None:
            return self._model, self._loaded_device

        with self._lock:
            if self._model is not None and self._loaded_device is not None:
                return self._model, self._loaded_device

            local_dir = self.validate_local_model_path(
                self.model_path, required_files=("config.json",)
            )
            device = resolve_device(self.requested_device)

            try:
                from transformers import AutoModel  # type: ignore
            except ImportError as exc:
                raise ModelLoadException(
                    "speech_recognition",
                    self.provider_name,
                    f"Missing optional ASR dependency '{exc.name}'.",
                ) from exc

            try:
                model = AutoModel.from_pretrained(
                    str(local_dir),
                    trust_remote_code=True,
                    local_files_only=True,
                )
                model = model.to(device)
                model.eval()
            except Exception as exc:
                logger.error(
                    "Failed to initialize IndicConformer local model",
                    extra={"extra_fields": {"error_type": type(exc).__name__}},
                )
                raise ModelLoadException(
                    "speech_recognition",
                    self.provider_name,
                    "Unable to load IndicConformer weights from the configured local directory.",
                ) from exc

            self._model = model
            self._loaded_device = device
            return model, device

    def _transcribe_sync(
        self, *, audio_bytes: bytes, filename: str, language_code: str
    ) -> TranscriptionResult:
        started = time.perf_counter()
        model, device = self._ensure_model_loaded()

        try:
            import torch  # type: ignore
            import torchaudio  # type: ignore
        except ImportError as exc:
            raise ModelLoadException(
                "speech_recognition",
                self.provider_name,
                f"Missing optional audio dependency '{exc.name}'.",
            ) from exc

        ext = extract_safe_extension(filename)
        with transient_audio_file(audio_bytes, extension=ext) as temp_path:
            try:
                waveform, sample_rate = torchaudio.load(str(temp_path))
            except Exception as exc:
                raise ValidationException(
                    "Uploaded audio could not be decoded for speech recognition."
                ) from exc

        if waveform.numel() == 0:
            raise ValidationException("Uploaded audio contains zero audio samples.")

        audio_duration = round(float(waveform.shape[-1]) / float(sample_rate), 3)

        if waveform.shape[0] > 1:
            waveform = torch.mean(waveform, dim=0, keepdim=True)
        if sample_rate != _TARGET_SAMPLE_RATE:
            resampler = torchaudio.transforms.Resample(
                orig_freq=sample_rate, new_freq=_TARGET_SAMPLE_RATE
            )
            waveform = resampler(waveform)

        waveform = waveform.to(device)
        with torch.no_grad():
            transcript = model(waveform, language_code, self.decoding_strategy)

        if isinstance(transcript, (list, tuple)):
            text = " ".join(str(part) for part in transcript).strip()
        else:
            text = str(transcript).strip()

        elapsed_ms = round((time.perf_counter() - started) * 1000, 2)
        return TranscriptionResult(
            transcript=text,
            detected_language=language_code,
            language_probability=None,
            duration_seconds=audio_duration,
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
        if language_hint == "auto":
            raise UnsupportedLanguageException(
                "auto",
                provider=self.provider_name,
                supported_languages=list(self.supported_languages),
                reason=(
                    "IndicConformer requires an explicit Indian language code "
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
