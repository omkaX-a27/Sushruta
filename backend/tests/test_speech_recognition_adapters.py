from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest

from app.core.config import Settings
from app.core.exceptions import (
    ModelLoadException,
    ModuleNotConfiguredException,
    UnsupportedLanguageException,
    ValidationException,
)
from app.modules.speech_recognition import (
    FasterWhisperAdapter,
    IndicConformerAdapter,
    IndicTranscribeAdapter,
    SpeechRecognitionService,
    normalize_language_code,
)
from app.modules.speech_recognition.audio_utils import validate_audio_upload


def test_language_normalization_handles_bcp47_and_names() -> None:
    assert normalize_language_code("hi-IN") == "hi"
    assert normalize_language_code("Tamil") == "ta"
    assert normalize_language_code("EN_US") == "en"
    assert normalize_language_code(None) == "auto"


def test_audio_upload_validation_rejects_invalid_inputs() -> None:
    with pytest.raises(ValidationException):
        validate_audio_upload(
            audio_bytes=b"",
            filename="empty.wav",
            content_type="audio/wav",
        )

    with pytest.raises(ValidationException):
        validate_audio_upload(
            audio_bytes=b"<html>not audio</html>",
            filename="fake.wav",
            content_type="audio/wav",
        )

    with pytest.raises(ValidationException):
        validate_audio_upload(
            audio_bytes=b"RIFF1234",
            filename="script.exe",
            content_type="audio/wav",
        )

    with pytest.raises(ValidationException):
        validate_audio_upload(
            audio_bytes=b"RIFF1234",
            filename="note.wav",
            content_type="application/pdf",
        )


def test_unavailable_local_model_paths_fail_gracefully(tmp_path: Path) -> None:
    missing_dir = tmp_path / "nonexistent-model"

    conformer_no_path = IndicConformerAdapter(model_path=None)
    assert conformer_no_path.is_available() is False
    with pytest.raises(ModuleNotConfiguredException):
        conformer_no_path.validate_local_model_path(None)

    conformer_missing = IndicConformerAdapter(model_path=str(missing_dir))
    assert conformer_missing.is_available() is False
    with pytest.raises(ModelLoadException):
        conformer_missing.validate_local_model_path(str(missing_dir))

    whisper_missing = FasterWhisperAdapter(model_path=str(missing_dir))
    assert whisper_missing.is_available() is False
    with pytest.raises(ModelLoadException):
        whisper_missing.validate_local_model_path(
            str(missing_dir), required_files=("model.bin", "config.json")
        )

    empty_dir = tmp_path / "empty-model-dir"
    empty_dir.mkdir()
    whisper_empty = FasterWhisperAdapter(model_path=str(empty_dir))
    assert whisper_empty.is_available() is False
    with pytest.raises(ModelLoadException):
        whisper_empty.validate_local_model_path(
            str(empty_dir), required_files=("model.bin", "config.json")
        )


@pytest.mark.asyncio
async def test_indic_conformer_model_loading_error_is_wrapped(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    model_dir = tmp_path / "indic-conformer"
    model_dir.mkdir()
    (model_dir / "config.json").write_text("{}", encoding="utf-8")

    fake_transformers = MagicMock()
    fake_transformers.AutoModel.from_pretrained.side_effect = RuntimeError("Corrupt weights")
    monkeypatch.setitem(__import__("sys").modules, "transformers", fake_transformers)

    adapter = IndicConformerAdapter(model_path=str(model_dir), device="cpu")
    with pytest.raises(ModelLoadException) as exc_info:
        await adapter.transcribe(
            audio_bytes=b"RIFF1234WAVEfmt ",
            filename="sample.wav",
            content_type="audio/wav",
            language_hint="hi",
        )
    assert exc_info.value.code == "MODEL_LOAD_ERROR"


@pytest.mark.asyncio
async def test_indic_conformer_rejects_unsupported_language_and_auto_without_fallback() -> None:
    service = SpeechRecognitionService(
        Settings(asr_provider="indic_conformer", asr_model_path="/tmp/unused")
    )

    with pytest.raises(UnsupportedLanguageException) as exc_auto:
        await service.transcribe(
            audio_bytes=b"RIFF1234",
            filename="voice.wav",
            content_type="audio/wav",
            language_hint="auto",
        )
    assert exc_auto.value.code == "UNSUPPORTED_LANGUAGE"

    with pytest.raises(UnsupportedLanguageException) as exc_en:
        await service.transcribe(
            audio_bytes=b"RIFF1234",
            filename="voice.wav",
            content_type="audio/wav",
            language_hint="en",
        )
    assert exc_en.value.code == "UNSUPPORTED_LANGUAGE"


@pytest.mark.asyncio
async def test_mocked_indic_conformer_and_faster_whisper_fallback(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    conformer_dir = tmp_path / "indic-conformer"
    whisper_dir = tmp_path / "faster-whisper"
    conformer_dir.mkdir()
    whisper_dir.mkdir()
    (conformer_dir / "config.json").write_text("{}", encoding="utf-8")
    (whisper_dir / "config.json").write_text("{}", encoding="utf-8")
    (whisper_dir / "model.bin").write_bytes(b"stub")

    # Mock IndicConformer path using fake torch/torchaudio/transformers
    fake_waveform = MagicMock()
    fake_waveform.numel.return_value = 16000
    fake_waveform.shape = (1, 16000)
    fake_waveform.to.return_value = fake_waveform

    fake_torch = MagicMock()
    fake_torch.no_grad.return_value.__enter__ = MagicMock(return_value=None)
    fake_torch.no_grad.return_value.__exit__ = MagicMock(return_value=False)

    fake_torchaudio = MagicMock()
    fake_torchaudio.load.return_value = (fake_waveform, 16000)

    fake_model = MagicMock(return_value="नमस्ते दुनिया")
    fake_model.to.return_value = fake_model
    fake_transformers = MagicMock()
    fake_transformers.AutoModel.from_pretrained.return_value = fake_model

    # Mock Faster-Whisper path
    fake_whisper_instance = MagicMock()
    fake_whisper_instance.transcribe.return_value = (
        [SimpleNamespace(text="Hello from local fallback")],
        SimpleNamespace(language="en", language_probability=0.98, duration=1.5),
    )
    fake_faster_whisper = MagicMock()
    fake_faster_whisper.WhisperModel.return_value = fake_whisper_instance

    sys_modules = __import__("sys").modules
    monkeypatch.setitem(sys_modules, "torch", fake_torch)
    monkeypatch.setitem(sys_modules, "torchaudio", fake_torchaudio)
    monkeypatch.setitem(sys_modules, "transformers", fake_transformers)
    monkeypatch.setitem(sys_modules, "faster_whisper", fake_faster_whisper)

    service = SpeechRecognitionService(
        Settings(
            asr_provider="indic_conformer",
            asr_model_path=str(conformer_dir),
            asr_fallback_provider="faster_whisper",
            asr_fallback_model_path=str(whisper_dir),
            asr_device="cpu",
        )
    )

    # 1. Hindi routes through primary IndicConformer
    hi_result = await service.transcribe(
        audio_bytes=b"RIFF1234WAVE",
        filename="hi.wav",
        content_type="audio/wav",
        language_hint="hi-IN",
    )
    assert hi_result.transcript == "नमस्ते दुनिया"
    assert hi_result.detected_language == "hi"
    assert hi_result.provider == "indic_conformer"
    assert hi_result.fallback_used is False
    assert hi_result.status == "transcribed"
    assert hi_result.processing_duration_ms >= 0.0

    # 2. Auto language detection routes cleanly to Faster-Whisper fallback
    auto_result = await service.transcribe(
        audio_bytes=b"RIFF1234WAVE",
        filename="en.wav",
        content_type="audio/wav",
        language_hint="auto",
    )
    assert auto_result.transcript == "Hello from local fallback"
    assert auto_result.detected_language == "en"
    assert auto_result.language_probability == 0.98
    assert auto_result.provider == "faster_whisper"
    assert auto_result.fallback_used is True
    assert auto_result.status == "transcribed"


@pytest.mark.asyncio
async def test_indic_transcribe_variant_languages_and_mocked_pipeline(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    model_dir = tmp_path / "indic-transcribe-flex"
    model_dir.mkdir()
    (model_dir / "config.json").write_text("{}", encoding="utf-8")

    fake_torch = MagicMock()
    fake_torch.float32 = "float32"
    fake_pipe = MagicMock(return_value={"text": "मैं ठीक हूँ"})
    fake_transformers = MagicMock()
    fake_transformers.pipeline.return_value = fake_pipe

    sys_modules = __import__("sys").modules
    monkeypatch.setitem(sys_modules, "torch", fake_torch)
    monkeypatch.setitem(sys_modules, "transformers", fake_transformers)

    adapter = IndicTranscribeAdapter(
        model_path=str(model_dir), variant="flex", device="cpu"
    )
    assert "bho" in adapter.supported_languages
    assert "en" in adapter.supported_languages

    res = await adapter.transcribe(
        audio_bytes=b"RIFF1234WAVE",
        filename="flex.wav",
        content_type="audio/wav",
        language_hint="hi",
    )
    assert res.transcript == "मैं ठीक हूँ"
    assert res.detected_language == "hi"
    assert res.provider == "indic_transcribe:flex"
    assert res.status == "transcribed"
