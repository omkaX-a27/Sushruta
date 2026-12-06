from fastapi.testclient import TestClient

from app.main import create_app
from tests.conftest import clear_cached_dependencies


def test_companion_chat_success_ephemeral_by_default(client: TestClient) -> None:
    response = client.post(
        "/api/v1/companion/chat",
        json={"message": "I feel overwhelmed with work today."},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    data = body["data"]
    assert data["detected_language"] == "en"
    assert "overwhelm" in data["emotional_signals"]
    assert data["memory_persisted"] is False
    assert data["model_backend"] == "local_stub"
    assert data["safety"]["risk_level"] == "none"


def test_companion_chat_rejects_whitespace_only_without_echoing_input(
    client: TestClient,
) -> None:
    response = client.post(
        "/api/v1/companion/chat",
        json={"message": "    "},
    )
    assert response.status_code == 422
    body = response.json()
    assert body["success"] is False
    assert body["error"]["code"] == "REQUEST_VALIDATION_ERROR"
    for err in body["error"]["details"]["validation_errors"]:
        assert "input" not in err


def test_healthcare_discovery_supports_regions_and_safe_fallback(
    client: TestClient,
) -> None:
    us_res = client.post(
        "/api/v1/companion/healthcare/discover",
        json={"concern_category": "crisis_support", "region_code": "US"},
    )
    assert us_res.status_code == 200
    assert us_res.json()["data"]["region_code"] == "US"
    assert any("988" in item["contact"] for item in us_res.json()["data"]["resources"])

    uk_res = client.post(
        "/api/v1/companion/healthcare/discover",
        json={"concern_category": "general_wellbeing", "region_code": "uk"},
    )
    assert uk_res.status_code == 200
    assert uk_res.json()["data"]["region_code"] == "GB"

    unmapped_res = client.post(
        "/api/v1/companion/healthcare/discover",
        json={"concern_category": "crisis_support", "region_code": "FR"},
    )
    assert unmapped_res.status_code == 200
    unmapped_data = unmapped_res.json()["data"]
    assert unmapped_data["region_code"] == "FR"
    assert all(r["region_code"] == "FR" for r in unmapped_data["resources"])


def test_unavailable_ollama_backend_returns_503_without_internal_url(
    monkeypatch,
) -> None:
    monkeypatch.setenv("LLM_BACKEND", "ollama")
    monkeypatch.setenv("LLM_BASE_URL", "http://127.0.0.1:59999")
    monkeypatch.setenv("LLM_TIMEOUT_SECONDS", "0.5")
    clear_cached_dependencies()
    try:
        with TestClient(create_app()) as local_client:
            response = local_client.post(
                "/api/v1/companion/chat",
                json={"message": "Hello, checking backend error handling."},
            )
            assert response.status_code == 503
            body = response.json()
            assert body["success"] is False
            assert body["error"]["code"] == "LLM_BACKEND_UNAVAILABLE"
            assert "endpoint" not in body["error"]["details"]
            assert "127.0.0.1" not in str(body)
    finally:
        clear_cached_dependencies()


def test_unsupported_llm_backend_returns_501(monkeypatch) -> None:
    monkeypatch.setenv("LLM_BACKEND", "unsupported_engine")
    clear_cached_dependencies()
    try:
        with TestClient(create_app()) as local_client:
            response = local_client.post(
                "/api/v1/companion/chat",
                json={"message": "Hello"},
            )
            assert response.status_code == 501
            assert response.json()["error"]["code"] == "UNSUPPORTED_LLM_BACKEND"
    finally:
        clear_cached_dependencies()
