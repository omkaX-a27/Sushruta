from fastapi import APIRouter, Depends

from app.api.dependencies import get_speech_recognition_service
from app.core.config import Settings, get_settings
from app.core.logging import request_id_ctx
from app.modules.speech_recognition import SpeechRecognitionService
from app.schemas.common import ApiResponse, HealthStatus, ModuleReadiness

router = APIRouter(tags=["Health"])


def _build_module_readiness(
    settings: Settings, asr_service: SpeechRecognitionService
) -> dict[str, ModuleReadiness]:
    backend = settings.llm_backend.lower()
    if backend == "ollama":
        llm_status = "ready"
    elif backend == "local_stub":
        llm_status = "stub"
    else:
        llm_status = "unconfigured"

    asr_caps = asr_service.capabilities()
    if asr_caps is None:
        asr_status = "unconfigured"
        asr_detail = f"model={settings.asr_model_name}"
    elif asr_caps.provider == "local_stub":
        asr_status = "stub"
        asr_detail = f"model={settings.asr_model_name}, device=cpu"
    elif asr_caps.model_ready:
        asr_status = "ready"
        asr_detail = (
            f"license={asr_caps.license}, device={asr_caps.device}, "
            f"languages={len(asr_caps.supported_languages)}"
        )
    else:
        asr_status = "unconfigured"
        asr_detail = (
            f"local model path missing or unavailable for provider={asr_caps.provider}"
        )

    tts_provider = settings.tts_provider.lower()
    tts_status = "unconfigured" if tts_provider == "unconfigured" else "stub"

    return {
        "safety": ModuleReadiness(
            name="safety",
            status="ready",
            provider="rule-based-boundary-guard",
            detail=f"strict_mode={settings.safety_strict_mode}",
        ),
        "language_processing": ModuleReadiness(
            name="language_processing",
            status="ready",
            provider="unicode-script-lexicon",
            detail="Lightweight text normalization and emotional signal tagging active.",
        ),
        "conversation_management": ModuleReadiness(
            name="conversation_management",
            status="ready",
            provider="in-memory-ttl-store",
            detail=f"ttl={settings.session_ttl_seconds}s, explicit_consent_required=True",
        ),
        "healthcare_discovery": ModuleReadiness(
            name="healthcare_discovery",
            status="ready",
            provider="curated-helpline-registry",
            detail=f"default_region={settings.default_region_code}",
        ),
        "llm_inference": ModuleReadiness(
            name="llm_inference",
            status=llm_status,
            provider=settings.llm_backend,
            detail=f"model={settings.llm_model_id}",
        ),
        "speech_recognition": ModuleReadiness(
            name="speech_recognition",
            status=asr_status,
            provider=settings.asr_provider,
            detail=asr_detail,
        ),
        "text_to_speech": ModuleReadiness(
            name="text_to_speech",
            status=tts_status,
            provider=settings.tts_provider,
            detail=f"voice={settings.tts_voice_id}",
        ),
    }


@router.get(
    "/health",
    response_model=ApiResponse[HealthStatus],
    summary="Service health and module readiness check",
)
async def health_check(
    settings: Settings = Depends(get_settings),
    asr_service: SpeechRecognitionService = Depends(get_speech_recognition_service),
) -> ApiResponse[HealthStatus]:
    """Return service liveness along with per-module configuration readiness."""
    modules = _build_module_readiness(settings, asr_service)
    overall_status = (
        "degraded"
        if modules["llm_inference"].status == "unconfigured"
        else "ok"
    )
    payload = HealthStatus(
        status=overall_status,
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env,
        modules=modules,
    )
    return ApiResponse(request_id=request_id_ctx.get(), data=payload)
