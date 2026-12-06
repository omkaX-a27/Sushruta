from typing import List
from pydantic import BaseModel, Field


class LanguageAnalysis(BaseModel):
    """Lightweight deterministic text analysis prior to LLM inference."""

    normalized_text: str
    detected_language: str
    emotional_signals: List[str] = Field(default_factory=list)
    word_count: int = 0
