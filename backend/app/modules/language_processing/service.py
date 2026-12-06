import re
from typing import Dict, List, Optional

from app.modules.language_processing.schemas import LanguageAnalysis

_EMOTION_LEXICON: Dict[str, tuple[str, ...]] = {
    "overwhelm": ("overwhelmed", "too much", "exhausted", "burned out", "burnout", "drained"),
    "anxiety": ("anxious", "worried", "panic", "nervous", "restless", "scared", "afraid"),
    "sadness": ("sad", "lonely", "empty", "hopeless", "down", "grief", "crying"),
    "stress": ("stressed", "pressure", "deadline", "tense", "can't sleep", "insomnia"),
    "seeking_clarity": ("confused", "unclear", "stuck", "lost", "unsure", "reflect"),
}


class LanguageProcessingService:
    """Lightweight text normalization, script-based language detection, and signal tagging."""

    def analyze(
        self, text: str, preferred_language: Optional[str] = "auto"
    ) -> LanguageAnalysis:
        normalized = re.sub(r"\s+", " ", text).strip()
        detected_language = self._detect_language(normalized, preferred_language)
        emotional_signals = self._extract_signals(normalized.lower())
        word_count = len(normalized.split()) if normalized else 0

        return LanguageAnalysis(
            normalized_text=normalized,
            detected_language=detected_language,
            emotional_signals=emotional_signals,
            word_count=word_count,
        )

    def _detect_language(
        self, text: str, preferred_language: Optional[str]
    ) -> str:
        if preferred_language and preferred_language.lower() != "auto":
            return preferred_language.lower()

        for ch in text:
            code = ord(ch)
            if 0x0900 <= code <= 0x097F:
                return "hi"
            if 0x0980 <= code <= 0x09FF:
                return "bn"
            if 0x0B80 <= code <= 0x0BFF:
                return "ta"
            if 0x0C00 <= code <= 0x0C7F:
                return "te"
            if 0x0C80 <= code <= 0x0CFF:
                return "kn"
            if 0x0D00 <= code <= 0x0D7F:
                return "ml"
        return "en"

    def _extract_signals(self, lowered_text: str) -> List[str]:
        signals: List[str] = []
        for signal, keywords in _EMOTION_LEXICON.items():
            if any(keyword in lowered_text for keyword in keywords):
                signals.append(signal)
        return signals
