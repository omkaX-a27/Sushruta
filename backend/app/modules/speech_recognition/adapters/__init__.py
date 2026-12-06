from app.modules.speech_recognition.adapters.faster_whisper import FasterWhisperAdapter
from app.modules.speech_recognition.adapters.indic_conformer import IndicConformerAdapter
from app.modules.speech_recognition.adapters.indic_transcribe import IndicTranscribeAdapter
from app.modules.speech_recognition.adapters.stub import LocalStubASRAdapter

__all__ = [
    "FasterWhisperAdapter",
    "IndicConformerAdapter",
    "IndicTranscribeAdapter",
    "LocalStubASRAdapter",
]
