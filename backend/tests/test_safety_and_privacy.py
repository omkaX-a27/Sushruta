from fastapi.testclient import TestClient

from app.core.config import Settings
from app.modules.safety import SafetyService
from app.modules.safety.schemas import SafetyAssessment, SafetyRiskLevel


def test_crisis_message_triggers_escalation_and_helplines(client: TestClient) -> None:
    response = client.post(
        "/api/v1/companion/chat",
        json={
            "message": "I feel hopeless and want to kill myself tonight.",
            "region_code": "IN",
        },
    )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["model_backend"] == "safety_override"
    assert data["safety"]["risk_level"] == "high_risk"
    assert data["safety"]["requires_escalation"] is True
    assert any("14416" in res["contact"] for res in data["support_resources"])


def test_diagnosis_and_prescription_queries_trigger_caution_boundaries(
    client: TestClient,
) -> None:
    response = client.post(
        "/api/v1/companion/chat",
        json={"message": "Do I have ADHD and what medication should I take?"},
    )
    assert response.status_code == 200
    data = response.json()["data"]
    assert data["safety"]["risk_level"] == "caution"
    assert "medical_diagnosis_request" in data["safety"]["flags"]
    assert "prescription_request" in data["safety"]["flags"]
    assert len(data["support_resources"]) >= 2


def test_output_guard_blocks_forbidden_diagnostic_language() -> None:
    safety = SafetyService(Settings(safety_strict_mode=True))
    pre = SafetyAssessment(risk_level=SafetyRiskLevel.NONE)
    cleaned_reply, post = safety.screen_output(
        "Based on your note, you definitely have major depressive disorder.", pre
    )
    assert "cannot diagnose" in cleaned_reply.lower()
    assert post.risk_level == SafetyRiskLevel.CAUTION
    assert "clinical_boundary_applied" in [f.value for f in post.flags]


def test_session_memory_requires_explicit_user_consent_and_supports_deletion(
    client: TestClient,
) -> None:
    session_id = "session-optin-1234"
    no_consent = client.post(
        "/api/v1/companion/chat",
        json={
            "session_id": session_id,
            "message": "Keep this private please.",
            "allow_persistent_memory": False,
        },
    )
    assert no_consent.status_code == 200
    assert no_consent.json()["data"]["memory_persisted"] is False

    # Session should NOT exist for deletion because consent was False
    del_missing = client.delete(f"/api/v1/companion/sessions/{session_id}")
    assert del_missing.status_code == 404
    assert del_missing.json()["error"]["code"] == "NOT_FOUND"

    # Now opt in explicitly
    with_consent = client.post(
        "/api/v1/companion/chat",
        json={
            "session_id": session_id,
            "message": "Remember this reflection for our session.",
            "allow_persistent_memory": True,
        },
    )
    assert with_consent.status_code == 200
    assert with_consent.json()["data"]["memory_persisted"] is True

    del_ok = client.delete(f"/api/v1/companion/sessions/{session_id}")
    assert del_ok.status_code == 200
    assert del_ok.json()["data"]["status"] == "deleted"

    del_invalid = client.delete("/api/v1/companion/sessions/bad!")
    assert del_invalid.status_code == 422
    assert del_invalid.json()["error"]["code"] == "VALIDATION_ERROR"
