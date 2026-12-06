import re
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator

from app.modules.healthcare_discovery.schemas import SupportResource
from app.modules.safety.schemas import SafetyAssessment

_SESSION_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{8,128}$")


class CompanionChatRequest(BaseModel):
    """Primary conversational turn request from the React frontend."""

    session_id: Optional[str] = Field(
        default=None,
        max_length=128,
        description="Optional client-provided session identifier; generated if omitted.",
    )
    message: str = Field(
        ...,
        min_length=1,
        max_length=4000,
        description="User reflection, thought, or question.",
    )
    preferred_language: Optional[str] = Field(
        default="auto",
        max_length=16,
        description="BCP-47 language code or 'auto' for lightweight detection.",
    )
    region_code: Optional[str] = Field(
        default=None,
        max_length=8,
        description="ISO country code (e.g. IN, US, GB) for verified helpline routing.",
    )
    allow_persistent_memory: bool = Field(
        default=False,
        description="Explicit user opt-in to store conversation turns in session memory.",
    )

    @field_validator("message")
    @classmethod
    def validate_non_blank_message(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty or whitespace only.")
        return cleaned

    @field_validator("session_id")
    @classmethod
    def validate_session_id(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            return None
        if not _SESSION_ID_PATTERN.fullmatch(cleaned):
            raise ValueError(
                "session_id must be 8-128 characters containing only letters, numbers, '-' or '_'."
            )
        return cleaned

    @field_validator("region_code")
    @classmethod
    def normalize_region_code(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip().upper()
        return cleaned or None


class CompanionChatResponse(BaseModel):
    """Structured companion turn output for the React UI."""

    session_id: str
    reply: str
    detected_language: str
    emotional_signals: List[str] = Field(default_factory=list)
    safety: SafetyAssessment
    support_resources: List[SupportResource] = Field(default_factory=list)
    memory_persisted: bool = False
    model_backend: str


class AudioTranscribeResponse(BaseModel):
    """Response for uploaded voice note transcription."""

    transcript: str
    detected_language: str
    language_probability: Optional[float] = None
    duration_seconds: Optional[float] = None
    processing_duration_ms: float = 0.0
    provider: str
    fallback_used: bool = False
    status: Literal["transcribed", "stub"]


class SpeechSynthesizeRequest(BaseModel):
    """Request to convert companion reply text into spoken audio metadata/bytes."""

    text: str = Field(..., min_length=1, max_length=2500)
    language: str = Field(default="en", max_length=16)
    voice_id: Optional[str] = Field(default=None, max_length=64)

    @field_validator("text")
    @classmethod
    def validate_non_blank_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Text for speech synthesis cannot be blank.")
        return cleaned


class SpeechSynthesizeResponse(BaseModel):
    """Metadata and optional base64 audio payload for TTS playback."""

    audio_base64: Optional[str] = None
    mime_type: str = "audio/wav"
    voice_id: str
    provider: str
    status: Literal["synthesized", "stub"]


class HealthcareDiscoveryRequest(BaseModel):
    """Query for non-diagnostic care guidance and verified regional support directories."""

    concern_category: Literal[
        "general_wellbeing",
        "emotional_distress",
        "sleep_and_stress",
        "crisis_support",
        "medical_triage_guidance",
    ] = "general_wellbeing"
    region_code: Optional[str] = Field(default=None, max_length=8)
    language: Optional[str] = Field(default="en", max_length=16)

    @field_validator("region_code")
    @classmethod
    def normalize_region_code(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip().upper()
        return cleaned or None


class HealthcareDiscoveryResponse(BaseModel):
    """Verified support pathways and non-diagnostic boundary guidance."""

    region_code: str
    guidance_note: str
    resources: List[SupportResource] = Field(default_factory=list)
