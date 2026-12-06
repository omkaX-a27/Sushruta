# Sushruta AI Backend

Independent, modular FastAPI foundation for Sushruta's privacy-first emotional wellbeing companion.

## Design Boundaries
- **Zero external paid AI APIs**: No Gemini, OpenAI, or Sarvam integrations.
- **No automatic model downloads**: All local AI adapters load strictly from pre-downloaded local paths (`local_files_only=True`).
- **Zero permanent audio storage**: Uploaded audio is validated in memory and passed only through an ephemeral `TemporaryDirectory` when required by an inference runtime, then deleted immediately.
- **Privacy-first memory**: Conversation history is ephemeral and only stored in memory when the user explicitly opts in via `allow_persistent_memory: true`.
- **Safety-first routing**: Pre- and post-generation screening enforces crisis escalation and non-diagnosis clinical boundaries.

## Multilingual Speech Recognition Architecture

The `speech_recognition` module (`backend/app/modules/speech_recognition/`) uses a provider abstraction (`BaseASRProvider`) with configurable primary and optional fallback adapters:

| Adapter (`ASR_PROVIDER`) | Model Family | License | Language Coverage | Auto Language Detection | Minimum Hardware (Typical) |
|---|---|---|---|---|---|
| `indic_conformer` | AI4Bharat `indic-conformer-600m-multilingual` (600M) | **MIT** | 22 scheduled Indian languages (IN-22; excludes English) | No (requires explicit `language_hint` or fallback) | ~3 GB VRAM (GPU) or ~8 GB RAM (CPU) |
| `indic_transcribe` | AI4Bharat / Bodhan AI `indic-transcribe-core` / `flex` (1.2B) | **Indic Open Model License v1.0** (attribution required) | 25 (`core`) / 27 (`flex`) incl. Indian English & code-mixed speech | No (requires explicit `language_hint` or fallback) | ~4 GB VRAM (GPU FP16) or ~4 GB+ RAM (INT8 ONNX CPU) |
| `faster_whisper` | SYSTRAN `faster-whisper` (CTranslate2) | **MIT** | ~99 languages incl. English + major Indian languages (`hi`, `bn`, `ta`, `te`, `mr`, `gu`, `kn`, `ml`, `pa`, `ur`, `ne`, `sa`, `sd`, `as`) | Yes (`info.language` + probability) | ~1–4.5 GB VRAM (CUDA) or ~2–4+ GB RAM (`int8` CPU) |
| `local_stub` | Interface stub | N/A | IN-22 + Whisper codes | Simulated (`en` fallback) | Any CPU |

### Offline ASR Setup Instructions
1. Install base API dependencies (`pip install -r requirements.txt`), plus the optional runtime packages for your chosen local ASR adapter:
   - **IndicConformer**: `pip install torch torchaudio transformers "onnx==1.20.1" "onnxruntime==1.20.1"` (or `onnxruntime-gpu`)
   - **Indic-Transcribe**: `pip install torch torchaudio transformers`
   - **Faster-Whisper**: `pip install faster-whisper`
2. Pre-download model weights separately into a local directory on your server (note: AI4Bharat Hugging Face repositories are gated and require accepting model card terms and authenticating with `huggingface-cli login` on your download machine).
3. Configure `.env`:
   ```env
   ASR_PROVIDER="indic_conformer"
   ASR_MODEL_PATH="/opt/models/indic-conformer-600m-multilingual"
   ASR_FALLBACK_PROVIDER="faster_whisper"
   ASR_FALLBACK_MODEL_PATH="/opt/models/faster-whisper-small"
   ASR_DEVICE="auto"
   ASR_COMPUTE_TYPE="auto"
   ASR_DECODING_STRATEGY="ctc"
   ASR_MAX_AUDIO_MB="15"
   ```

## Directory Structure

```text
backend/
├── .env.example
├── Dockerfile
├── requirements.txt
├── requirements-dev.txt
├── README.md
├── docs/
│   └── FRONTEND_CONTRACT.md
├── tests/
│   ├── __init__.py
│   ├── conftest.py
│   ├── test_companion_api.py
│   ├── test_health.py
│   ├── test_safety_and_privacy.py
│   ├── test_speech_and_tts.py
│   └── test_speech_recognition_adapters.py
└── app/
    ├── main.py
    ├── core/
    ├── schemas/
    ├── api/
    └── modules/
        ├── speech_recognition/
        │   ├── adapters/
        │   │   ├── faster_whisper.py
        │   │   ├── indic_conformer.py
        │   │   ├── indic_transcribe.py
        │   │   └── stub.py
        │   ├── audio_utils.py
        │   ├── base.py
        │   ├── languages.py
        │   ├── schemas.py
        │   └── service.py
        ├── language_processing/
        ├── llm_inference/
        ├── text_to_speech/
        ├── conversation_management/
        ├── healthcare_discovery/
        └── safety/
```

## Quick Start (Local Python Environment)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Interactive OpenAPI documentation is automatically served at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

## Running Automated Tests

Install test dependencies (`pytest`, `pytest-asyncio`, and runtime requirements) in your Python virtual environment and run the test suite from `backend/`:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
pytest -v
```

## Windows PowerShell CPU-First Execution (8 GB RAM / Intel i5)

For an initial CPU-only local test covering **Bengali (`bn`)**, **Hindi (`hi`)**, and **English (`en`)** on an 8 GB RAM / Intel i5 machine with no NVIDIA GPU, install **only** the `faster-whisper` CTranslate2 INT8 runtime:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
pip install -r requirements-asr-faster-whisper.txt
Copy-Item .env.example .env
```

After manually placing a pre-downloaded CTranslate2 Faster-Whisper model directory (for example `Systran/faster-whisper-small`) on disk and configuring `.env` (`ASR_PROVIDER="faster_whisper"`, `ASR_MODEL_PATH="C:\models\faster-whisper-small"`, `ASR_DEVICE="cpu"`, `ASR_COMPUTE_TYPE="int8"`, `ASR_CPU_THREADS="4"`):

```powershell
python scripts/validate_asr.py
python scripts/validate_asr.py --synthetic-smoke --language en
python scripts/validate_asr.py --audio C:\path\to\short_test_clip.wav --language bn
pytest -v
```

## Docker Deployment

```bash
cd backend
docker build -t sushruta-backend .
docker run --rm -p 8000:8000 --env-file .env.example sushruta-backend
```

## Endpoints Overview
- `GET /health` — Lightweight liveness check + module readiness status.
- `GET /api/v1/health` — Versioned readiness check + module adapter configuration.
- `POST /api/v1/companion/chat` — Safety-screened conversational reflection turn.
- `POST /api/v1/companion/transcribe` — Multipart audio upload for offline multilingual ASR (`ASR_PROVIDER` + optional `ASR_FALLBACK_PROVIDER`).
- `POST /api/v1/companion/synthesize` — Text-to-speech synthesis interface (`TTS_PROVIDER`).
- `POST /api/v1/companion/healthcare/discover` — Verified regional crisis helplines and non-diagnostic professional care pathways.
- `DELETE /api/v1/companion/sessions/{session_id}` — Explicit user deletion of session memory.
