from fastapi.testclient import TestClient

from app.main import create_app
from tests.conftest import clear_cached_dependencies


def test_root_and_v1_health_endpoints(client: TestClient) -> None:
    for path in ("/health", "/api/v1/health"):
        response = client.get(path)
        assert response.status_code == 200
        body = response.json()
        assert body["success"] is True
        assert body["data"]["status"] == "ok"
        modules = body["data"]["modules"]
        assert set(modules.keys()) == {
            "safety",
            "language_processing",
            "conversation_management",
            "healthcare_discovery",
            "llm_inference",
            "speech_recognition",
            "text_to_speech",
        }
        assert modules["llm_inference"]["status"] == "stub"
        assert modules["speech_recognition"]["status"] == "unconfigured"
        assert modules["text_to_speech"]["status"] == "unconfigured"


def test_health_reports_degraded_when_llm_backend_invalid(monkeypatch) -> None:
    monkeypatch.setenv("LLM_BACKEND", "invalid_provider")
    clear_cached_dependencies()
    try:
        with TestClient(create_app()) as local_client:
            response = local_client.get("/api/v1/health")
            assert response.status_code == 200
            body = response.json()
            assert body["data"]["status"] == "degraded"
            assert body["data"]["modules"]["llm_inference"]["status"] == "unconfigured"
    finally:
        clear_cached_dependencies()


def test_request_id_header_is_validated_and_propagated(client: TestClient) -> None:
    valid_res = client.get("/health", headers={"X-Request-ID": "trace-abc_123"})
    assert valid_res.headers["X-Request-ID"] == "trace-abc_123"
    assert valid_res.json()["request_id"] == "trace-abc_123"

    malicious_res = client.get("/health", headers={"X-Request-ID": "bad\nheader value!"})
    assert malicious_res.headers["X-Request-ID"] != "bad\nheader value!"
    assert len(malicious_res.headers["X-Request-ID"]) >= 32
