from app.modules.speech_recognition.adapters import (
    FasterWhisperAdapter,
    IndicConformerAdapter,
    IndicTranscribeAdapter,
    LocalStubASRAdapter,
)
from app.modules.speech_recognition.audio_utils import (
    ALLOWED_AUDIO_EXTENSIONS,
    ALLOWED_AUDIO_TYPES,
    DEFAULT_MAX_AUDIO_BYTES,
)
from app.modules.speech_recognition.base import BaseASRProvider
from app.modules.speech_recognition.languages import (
    FASTER_WHISPER_SUPPORTED_LANGUAGES,
    IN_22_LANGUAGES,
    INDIC_TRANSCRIBE_CORE_LANGUAGES,
    INDIC_TRANSCRIBE_FLEX_LANGUAGES,
    normalize_language_code,
)
from app.modules.speech_recognition.schemas import ASRCapabilities, TranscriptionResult
from app.modules.speech_recognition.service import (
    MAX_AUDIO_BYTES,
    SpeechRecognitionService,
    build_asr_provider,
)

__all__ = [
    "ALLOWED_AUDIO_EXTENSIONS",
    "ALLOWED_AUDIO_TYPES",
    "ASRCapabilities",
    "BaseASRProvider",
    "DEFAULT_MAX_AUDIO_BYTES",
    "FASTER_WHISPER_SUPPORTED_LANGUAGES",
    "FasterWhisperAdapter",
    "IN_22_LANGUAGES",
    "INDIC_TRANSCRIBE_CORE_LANGUAGES",
    "INDIC_TRANSCRIBE_FLEX_LANGUAGES",
    "IndicConformerAdapter",
    "IndicTranscribeAdapter",
    "LocalStubASRAdapter",
    "MAX_AUDIO_BYTES",
    "SpeechRecognitionService",
    "TranscriptionResult",
    "build_asr_provider",
    "normalize_language_code",
]
