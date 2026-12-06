from fastapi.testclient import TestClient

from app.main import create_app
from app.modules.speech_recognition import MAX_AUDIO_BYTES
from tests.conftest import clear_cached_dependencies


def test_transcribe_and_synthesize_return_501_when_unconfigured(
    client: TestClient,
) -> None:
    transcribe_res = client.post(
        "/api/v1/companion/transcribe",
        files={"file": ("note.wav", b"RIFF1234", "audio/wav")},
    )
    assert transcribe_res.status_code == 501
    assert transcribe_res.json()["error"]["code"] == "MODULE_NOT_CONFIGURED"

    synth_res = client.post(
        "/api/v1/companion/synthesize",
        json={"text": "Take a slow, steady breath."},
    )
    assert synth_res.status_code == 501
    assert synth_res.json()["error"]["code"] == "MODULE_NOT_CONFIGURED"


def test_transcribe_and_synthesize_local_stub_and_validation(monkeypatch) -> None:
    monkeypatch.setenv("ASR_PROVIDER", "local_stub")
    monkeypatch.setenv("TTS_PROVIDER", "local_stub")
    clear_cached_dependencies()
    try:
        with TestClient(create_app()) as local_client:
            # Browser MediaRecorder codec parameters should be accepted
            ok_res = local_client.post(
                "/api/v1/companion/transcribe",
                files={"file": ("../voice.webm", b"webm-bytes", "audio/webm;codecs=opus")},
                data={"language_hint": "hi"},
            )
            assert ok_res.status_code == 200
            data = ok_res.json()["data"]
            assert data["status"] == "stub"
            assert data["detected_language"] == "hi"
            assert ".." not in data["transcript"]

            # Empty audio rejected
            empty_res = local_client.post(
                "/api/v1/companion/transcribe",
                files={"file": ("empty.wav", b"", "audio/wav")},
            )
            assert empty_res.status_code == 422

            # Unsupported content type rejected
            bad_mime_res = local_client.post(
                "/api/v1/companion/transcribe",
                files={"file": ("note.txt", b"hello", "text/plain")},
            )
            assert bad_mime_res.status_code == 422

            # Oversized payload rejected
            oversized_res = local_client.post(
                "/api/v1/companion/transcribe",
                files={
                    "file": (
                        "huge.wav",
                        b"a" * (MAX_AUDIO_BYTES + 1),
                        "audio/wav",
                    )
                },
            )
            assert oversized_res.status_code == 422

            # TTS stub works
            tts_ok = local_client.post(
                "/api/v1/companion/synthesize",
                json={"text": "You are not alone.", "language": "en"},
            )
            assert tts_ok.status_code == 200
            assert tts_ok.json()["data"]["status"] == "stub"

            # Blank TTS text rejected
            tts_blank = local_client.post(
                "/api/v1/companion/synthesize",
                json={"text": "   "},
            )
            assert tts_blank.status_code == 422
    finally:
        clear_cached_dependencies()
