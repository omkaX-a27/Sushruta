from typing import Dict, Optional
from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.api.dependencies import (
    get_conversation_manager,
    get_healthcare_discovery_service,
    get_language_service,
    get_llm_service,
    get_safety_service,
    get_speech_recognition_service,
    get_text_to_speech_service,
)
from app.core.config import Settings, get_settings
from app.core.logging import request_id_ctx
from app.modules.conversation_management import ConversationManager
from app.modules.healthcare_discovery import HealthcareDiscoveryService
from app.modules.language_processing import LanguageProcessingService
from app.modules.llm_inference import LLMInferenceService
from app.modules.llm_inference.schemas import LLMGenerationRequest, LLMMessage
from app.modules.safety import SafetyService
from app.modules.safety.schemas import SafetyRiskLevel
from app.modules.speech_recognition import SpeechRecognitionService
from app.modules.text_to_speech import TextToSpeechService
from app.schemas.common import ApiResponse
from app.schemas.companion import (
    AudioTranscribeResponse,
    CompanionChatRequest,
    CompanionChatResponse,
    HealthcareDiscoveryRequest,
    HealthcareDiscoveryResponse,
    SpeechSynthesizeRequest,
    SpeechSynthesizeResponse,
)

router = APIRouter(prefix="/companion", tags=["Companion"])


@router.post(
    "/chat",
    response_model=ApiResponse[CompanionChatResponse],
    summary="Process a companion reflection turn",
)
async def companion_chat(
    payload: CompanionChatRequest,
    safety: SafetyService = Depends(get_safety_service),
    language_service: LanguageProcessingService = Depends(get_language_service),
    conversations: ConversationManager = Depends(get_conversation_manager),
    llm: LLMInferenceService = Depends(get_llm_service),
    healthcare: HealthcareDiscoveryService = Depends(get_healthcare_discovery_service),
) -> ApiResponse[CompanionChatResponse]:
    """Run safety screening, language analysis, LLM reflection, and care discovery."""
    session_id = conversations.resolve_session_id(payload.session_id)
    analysis = language_service.analyze(
        payload.message, preferred_language=payload.preferred_language
    )
    pre_safety = safety.screen_input(analysis.normalized_text)

    if pre_safety.requires_escalation and pre_safety.guidance_override:
        final_reply = pre_safety.guidance_override
        post_safety = pre_safety
        model_backend = "safety_override"
        _, _, resources = healthcare.discover(
            concern_category="crisis_support",
            region_code=payload.region_code,
            crisis_priority=True,
        )
    else:
        history_turns = conversations.get_history(session_id)
        llm_history = [
            LLMMessage(role=turn.role, content=turn.content)
            for turn in history_turns
        ]
        generated = await llm.generate(
            LLMGenerationRequest(
                user_message=analysis.normalized_text,
                detected_language=analysis.detected_language,
                emotional_signals=analysis.emotional_signals,
                history=llm_history,
                caution_disclaimer=pre_safety.disclaimer,
            )
        )
        final_reply, post_safety = safety.screen_output(generated.reply, pre_safety)
        model_backend = generated.backend
        resources = []
        if post_safety.risk_level == SafetyRiskLevel.CAUTION:
            _, _, resources = healthcare.discover(
                concern_category="medical_triage_guidance",
                region_code=payload.region_code,
            )

    persisted = conversations.record_exchange(
        session_id=session_id,
        user_message=analysis.normalized_text,
        assistant_reply=final_reply,
        allow_persistent_memory=payload.allow_persistent_memory,
    )

    response_data = CompanionChatResponse(
        session_id=session_id,
        reply=final_reply,
        detected_language=analysis.detected_language,
        emotional_signals=analysis.emotional_signals,
        safety=post_safety,
        support_resources=resources,
        memory_persisted=persisted,
        model_backend=model_backend,
    )
    return ApiResponse(request_id=request_id_ctx.get(), data=response_data)


@router.post(
    "/transcribe",
    response_model=ApiResponse[AudioTranscribeResponse],
    summary="Transcribe uploaded voice reflection audio",
)
async def transcribe_audio(
    file: UploadFile = File(...),
    language_hint: Optional[str] = Form(default="auto"),
    asr: SpeechRecognitionService = Depends(get_speech_recognition_service),
    settings: Settings = Depends(get_settings),
) -> ApiResponse[AudioTranscribeResponse]:
    """Accept an audio upload and route it to the configured self-hosted ASR adapter."""
    max_bytes = settings.asr_max_audio_mb * 1024 * 1024
    audio_bytes = await file.read(max_bytes + 1)
    result = await asr.transcribe(
        audio_bytes=audio_bytes,
        filename=file.filename or "audio-note",
        content_type=file.content_type,
        language_hint=language_hint,
    )
    return ApiResponse(
        request_id=request_id_ctx.get(),
        data=AudioTranscribeResponse(**result.model_dump()),
    )


@router.post(
    "/synthesize",
    response_model=ApiResponse[SpeechSynthesizeResponse],
    summary="Synthesize spoken audio from companion text",
)
async def synthesize_speech(
    payload: SpeechSynthesizeRequest,
    tts: TextToSpeechService = Depends(get_text_to_speech_service),
) -> ApiResponse[SpeechSynthesizeResponse]:
    """Convert reply text into audio via the configured self-hosted TTS adapter."""
    result = await tts.synthesize(
        text=payload.text,
        language=payload.language,
        voice_id=payload.voice_id,
    )
    return ApiResponse(
        request_id=request_id_ctx.get(),
        data=SpeechSynthesizeResponse(**result.model_dump()),
    )


@router.post(
    "/healthcare/discover",
    response_model=ApiResponse[HealthcareDiscoveryResponse],
    summary="Discover regional helplines and professional care pathways",
)
async def discover_healthcare_support(
    payload: HealthcareDiscoveryRequest,
    healthcare: HealthcareDiscoveryService = Depends(get_healthcare_discovery_service),
) -> ApiResponse[HealthcareDiscoveryResponse]:
    """Return non-diagnostic care guidance and verified regional support numbers."""
    region, guidance, resources = healthcare.discover(
        concern_category=payload.concern_category,
        region_code=payload.region_code,
        crisis_priority=(payload.concern_category == "crisis_support"),
    )
    return ApiResponse(
        request_id=request_id_ctx.get(),
        data=HealthcareDiscoveryResponse(
            region_code=region,
            guidance_note=guidance,
            resources=resources,
        ),
    )


@router.delete(
    "/sessions/{session_id}",
    response_model=ApiResponse[Dict[str, str]],
    summary="Clear ephemeral session history",
)
async def delete_session(
    session_id: str,
    conversations: ConversationManager = Depends(get_conversation_manager),
) -> ApiResponse[Dict[str, str]]:
    """Delete an in-memory conversation session on user request."""
    conversations.delete_session(session_id)
    return ApiResponse(
        request_id=request_id_ctx.get(),
        data={"session_id": session_id, "status": "deleted"},
    )
