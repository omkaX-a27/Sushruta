from typing import Optional

# 22 scheduled Indian languages supported by ai4bharat/indic-conformer-600m-multilingual (MIT)
IN_22_LANGUAGES: tuple[str, ...] = (
    "as",   # Assamese
    "bn",   # Bengali
    "brx",  # Bodo
    "doi",  # Dogri
    "gu",   # Gujarati
    "hi",   # Hindi
    "kn",   # Kannada
    "ks",   # Kashmiri
    "kok",  # Konkani
    "mai",  # Maithili
    "ml",   # Malayalam
    "mni",  # Meitei (Manipuri)
    "mr",   # Marathi
    "ne",   # Nepali
    "or",   # Odia
    "pa",   # Punjabi
    "sa",   # Sanskrit
    "sat",  # Santali
    "sd",   # Sindhi
    "ta",   # Tamil
    "te",   # Telugu
    "ur",   # Urdu
)

# 25 languages supported by Indic-Transcribe-Core (IN-22 + Indian English + widely used regional coverage)
INDIC_TRANSCRIBE_CORE_LANGUAGES: tuple[str, ...] = (
    *IN_22_LANGUAGES,
    "en",   # Indian English
    "tcy",  # Tulu
    "bh",   # Bihari / Bhojpuri family fallback code
)

# 27 languages supported by Indic-Transcribe-Flex (adds Chhattisgarhi, Haryanvi, Bhili, Bhojpuri, etc.)
INDIC_TRANSCRIBE_FLEX_LANGUAGES: tuple[str, ...] = (
    *IN_22_LANGUAGES,
    "en",   # Indian English
    "bho",  # Bhojpuri
    "hne",  # Chhattisgarhi
    "bgc",  # Haryanvi
    "bhb",  # Bhili
)

# Major Indian languages + English reliably covered by Faster-Whisper (MIT)
FASTER_WHISPER_SUPPORTED_LANGUAGES: tuple[str, ...] = (
    "en",
    "hi",
    "bn",
    "ta",
    "te",
    "mr",
    "gu",
    "kn",
    "ml",
    "pa",
    "ur",
    "ne",
    "sa",
    "sd",
    "as",
)

_LANGUAGE_ALIASES: dict[str, str] = {
    "en-in": "en",
    "en-us": "en",
    "en-gb": "en",
    "hi-in": "hi",
    "bn-in": "bn",
    "ta-in": "ta",
    "te-in": "te",
    "mr-in": "mr",
    "gu-in": "gu",
    "kn-in": "kn",
    "ml-in": "ml",
    "pa-in": "pa",
    "ur-in": "ur",
    "or-in": "or",
    "as-in": "as",
    "ne-np": "ne",
    "hindi": "hi",
    "english": "en",
    "bengali": "bn",
    "tamil": "ta",
    "telugu": "te",
    "marathi": "mr",
    "gujarati": "gu",
    "kannada": "kn",
    "malayalam": "ml",
    "punjabi": "pa",
    "urdu": "ur",
    "odia": "or",
    "assamese": "as",
    "nepali": "ne",
}


def normalize_language_code(language_hint: Optional[str]) -> str:
    """Normalize BCP-47 hints and common names into canonical ISO/Indic codes."""
    if not language_hint:
        return "auto"
    cleaned = language_hint.strip().lower().replace("_", "-")
    if not cleaned or cleaned == "auto":
        return "auto"
    if cleaned in _LANGUAGE_ALIASES:
        return _LANGUAGE_ALIASES[cleaned]
    if "-" in cleaned:
        prefix = cleaned.split("-", 1)[0]
        return _LANGUAGE_ALIASES.get(prefix, prefix)
    return cleaned
