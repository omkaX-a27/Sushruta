import sys
from pathlib import Path
from typing import Iterator

import pytest
from fastapi.testclient import TestClient

# Ensure backend/ is importable when pytest is invoked from repository root or backend/
BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.api.dependencies import (
    get_conversation_manager,
    get_healthcare_discovery_service,
    get_language_service,
    get_llm_service,
    get_safety_service,
    get_speech_recognition_service,
    get_text_to_speech_service,
)
from app.core.config import get_settings
from app.main import create_app


def clear_cached_dependencies() -> None:
    get_settings.cache_clear()
    get_safety_service.cache_clear()
    get_language_service.cache_clear()
    get_conversation_manager.cache_clear()
    get_llm_service.cache_clear()
    get_speech_recognition_service.cache_clear()
    get_text_to_speech_service.cache_clear()
    get_healthcare_discovery_service.cache_clear()


@pytest.fixture()
def client(monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    monkeypatch.setenv("LLM_BACKEND", "local_stub")
    monkeypatch.setenv("ASR_PROVIDER", "unconfigured")
    monkeypatch.setenv("TTS_PROVIDER", "unconfigured")
    monkeypatch.setenv("DEFAULT_REGION_CODE", "IN")
    clear_cached_dependencies()

    app = create_app()
    with TestClient(app) as test_client:
        yield test_client

    clear_cached_dependencies()
