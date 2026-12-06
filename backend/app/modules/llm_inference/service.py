import httpx

from app.core.config import Settings
from app.core.exceptions import SushrutaBaseException
from app.core.logging import get_logger
from app.modules.llm_inference.prompts import SUSHRUTA_SYSTEM_PROMPT
from app.modules.llm_inference.schemas import (
    LLMGenerationRequest,
    LLMGenerationResult,
)

logger = get_logger("sushruta.modules.llm_inference")


class LLMInferenceService:
    """Self-hosted / local LLM inference adapter (zero external paid APIs)."""

    def __init__(self, settings: Settings) -> None:
        self.backend = settings.llm_backend.lower()
        self.base_url = settings.llm_base_url.rstrip("/")
        self.model_id = settings.llm_model_id
        self.timeout_seconds = settings.llm_timeout_seconds

    async def generate(self, request: LLMGenerationRequest) -> LLMGenerationResult:
        if self.backend == "local_stub":
            return self._generate_local_stub(request)

        if self.backend == "ollama":
            return await self._generate_ollama(request)

        raise SushrutaBaseException(
            f"Unsupported LLM_BACKEND '{self.backend}'. Allowed values: local_stub, ollama.",
            code="UNSUPPORTED_LLM_BACKEND",
            status_code=501,
            details={"llm_backend": self.backend},
        )

    def _generate_local_stub(
        self, request: LLMGenerationRequest
    ) -> LLMGenerationResult:
        """Deterministic reflection placeholder until a local model server is attached."""
        signals = ", ".join(request.emotional_signals) if request.emotional_signals else "reflection"
        reply = (
            "Thank you for sharing what is on your mind. "
            f"I hear notes of {signals} in what you wrote. "
            "Take a slow breath—would you like to unpack what feels heaviest right now, "
            "or focus on one small step that would bring steadiness today?"
        )
        if request.caution_disclaimer:
            reply = f"{reply}\n\n{request.caution_disclaimer}"

        return LLMGenerationResult(
            reply=reply,
            backend="local_stub",
            model_id=self.model_id,
        )

    async def _generate_ollama(
        self, request: LLMGenerationRequest
    ) -> LLMGenerationResult:
        """Call a self-hosted Ollama server over HTTP without third-party cloud keys."""
        messages = [{"role": "system", "content": SUSHRUTA_SYSTEM_PROMPT}]
        for turn in request.history:
            messages.append({"role": turn.role, "content": turn.content})
        messages.append({"role": "user", "content": request.user_message})

        endpoint = f"{self.base_url}/api/chat"
        payload = {
            "model": self.model_id,
            "messages": messages,
            "stream": False,
        }

        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post(endpoint, json=payload)
                response.raise_for_status()
                body = response.json()
        except (httpx.HTTPError, ValueError) as exc:
            logger.error(
                "Self-hosted Ollama inference request failed",
                extra={
                    "extra_fields": {
                        "backend": self.backend,
                        "model_id": self.model_id,
                        "error_type": type(exc).__name__,
                    }
                },
            )
            raise SushrutaBaseException(
                "Self-hosted LLM server is unreachable or returned an invalid response.",
                code="LLM_BACKEND_UNAVAILABLE",
                status_code=503,
                details={"backend": self.backend},
            ) from exc

        content = (body.get("message") or {}).get("content", "").strip()
        if not content:
            raise SushrutaBaseException(
                "Self-hosted LLM server returned an empty response.",
                code="LLM_EMPTY_RESPONSE",
                status_code=502,
            )

        return LLMGenerationResult(
            reply=content,
            backend="ollama",
            model_id=self.model_id,
        )
