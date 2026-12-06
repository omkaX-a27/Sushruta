from typing import Literal, Optional
from pydantic import BaseModel


class SpeechSynthesisResult(BaseModel):
    audio_base64: Optional[str] = None
    mime_type: str = "audio/wav"
    voice_id: str
    provider: str
    status: Literal["synthesized", "stub"]
