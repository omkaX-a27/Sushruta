from typing import Optional

from app.core.config import Settings
from app.core.exceptions import ModuleNotConfiguredException, ValidationException
from app.modules.text_to_speech.schemas import SpeechSynthesisResult


class TextToSpeechService:
    """Modular TTS adapter ready for self-hosted engines (e.g., Piper or Kokoro)."""

    def __init__(self, settings: Settings) -> None:
        self.provider = settings.tts_provider.lower()
        self.default_voice_id = settings.tts_voice_id

    async def synthesize(
        self,
        *,
        text: str,
        language: str = "en",
        voice_id: Optional[str] = None,
    ) -> SpeechSynthesisResult:
        cleaned = text.strip()
        if not cleaned:
            raise ValidationException("Text for speech synthesis cannot be blank.")

        selected_voice = voice_id or self.default_voice_id

        if self.provider == "local_stub":
            return SpeechSynthesisResult(
                audio_base64=None,
                mime_type="audio/wav",
                voice_id=selected_voice,
                provider=f"local_stub:{language}",
                status="stub",
            )

        raise ModuleNotConfiguredException(
            "text_to_speech",
            f"TTS_PROVIDER is '{self.provider}'. Attach a self-hosted Piper/Kokoro "
            "adapter or set TTS_PROVIDER=local_stub for interface testing.",
        )
