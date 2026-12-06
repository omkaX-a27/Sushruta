from typing import List, Literal, Optional
from pydantic import BaseModel, Field


class LLMMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str


class LLMGenerationRequest(BaseModel):
    user_message: str
    detected_language: str = "en"
    emotional_signals: List[str] = Field(default_factory=list)
    history: List[LLMMessage] = Field(default_factory=list)
    caution_disclaimer: Optional[str] = None


class LLMGenerationResult(BaseModel):
    reply: str
    backend: str
    model_id: str
