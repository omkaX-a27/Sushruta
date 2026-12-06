from functools import lru_cache

from app.core.config import get_settings
from app.modules.conversation_management import ConversationManager
from app.modules.healthcare_discovery import HealthcareDiscoveryService
from app.modules.language_processing import LanguageProcessingService
from app.modules.llm_inference import LLMInferenceService
from app.modules.safety import SafetyService
from app.modules.speech_recognition import SpeechRecognitionService
from app.modules.text_to_speech import TextToSpeechService


@lru_cache(maxsize=1)
def get_safety_service() -> SafetyService:
    return SafetyService(get_settings())


@lru_cache(maxsize=1)
def get_language_service() -> LanguageProcessingService:
    return LanguageProcessingService()


@lru_cache(maxsize=1)
def get_conversation_manager() -> ConversationManager:
    return ConversationManager(get_settings())


@lru_cache(maxsize=1)
def get_llm_service() -> LLMInferenceService:
    return LLMInferenceService(get_settings())


@lru_cache(maxsize=1)
def get_speech_recognition_service() -> SpeechRecognitionService:
    return SpeechRecognitionService(get_settings())


@lru_cache(maxsize=1)
def get_text_to_speech_service() -> TextToSpeechService:
    return TextToSpeechService(get_settings())


@lru_cache(maxsize=1)
def get_healthcare_discovery_service() -> HealthcareDiscoveryService:
    return HealthcareDiscoveryService(get_settings())
