from functools import lru_cache
from typing import List, Optional
from urllib.parse import urlparse

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Environment-driven configuration for the Sushruta AI backend."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application metadata
    app_name: str = Field(default="Sushruta AI Backend")
    app_version: str = Field(default="0.1.0")
    app_env: str = Field(default="development")
    debug: bool = Field(default=False)
    host: str = Field(default="0.0.0.0")
    port: int = Field(default=8000, ge=1, le=65535)
    api_v1_prefix: str = Field(default="/api/v1")

    # Logging
    log_level: str = Field(default="INFO")
    log_format: str = Field(default="json")

    # Frontend CORS origins
    cors_origins: str = Field(
        default="http://localhost:3000,http://127.0.0.1:3000"
    )

    # Conversation management
    session_ttl_seconds: int = Field(default=3600, ge=60)
    max_history_turns: int = Field(default=20, ge=1, le=100)
    max_sessions: int = Field(default=1000, ge=10, le=100000)
    default_allow_persistent_memory: bool = Field(default=False)

    # Self-hosted / open-source Speech Recognition (zero external paid APIs)
    asr_provider: str = Field(default="unconfigured")
    asr_fallback_provider: str = Field(default="none")
    asr_model_name: str = Field(default="ai4bharat/indic-conformer-600m-multilingual")
    asr_model_path: Optional[str] = Field(default=None)
    asr_fallback_model_path: Optional[str] = Field(default=None)
    asr_device: str = Field(default="auto")
    asr_compute_type: str = Field(default="auto")
    asr_cpu_threads: int = Field(default=0, ge=0, le=64)
    asr_decoding_strategy: str = Field(default="ctc")
    asr_indic_transcribe_variant: str = Field(default="flex")
    asr_max_audio_mb: int = Field(default=15, ge=1, le=50)
    asr_allow_auto_download: bool = Field(default=False)

    # Self-hosted / open-source LLM & TTS configuration
    llm_backend: str = Field(default="local_stub")
    llm_base_url: str = Field(default="http://localhost:11434")
    llm_model_id: str = Field(default="sushruta-local-placeholder")
    llm_timeout_seconds: float = Field(default=30.0, gt=0)

    tts_provider: str = Field(default="unconfigured")
    tts_voice_id: str = Field(default="calm-neutral")

    # Safety & Healthcare Discovery
    safety_strict_mode: bool = Field(default=True)
    default_region_code: str = Field(default="IN")

    @field_validator("log_level")
    @classmethod
    def validate_log_level(cls, value: str) -> str:
        allowed = {"DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"}
        upper = value.upper()
        if upper not in allowed:
            raise ValueError(f"LOG_LEVEL must be one of {sorted(allowed)}")
        return upper

    @field_validator("asr_device")
    @classmethod
    def validate_asr_device(cls, value: str) -> str:
        allowed = {"auto", "cpu", "cuda", "mps"}
        lower = value.strip().lower()
        if lower not in allowed:
            raise ValueError(f"ASR_DEVICE must be one of {sorted(allowed)}")
        return lower

    @field_validator("asr_compute_type")
    @classmethod
    def validate_asr_compute_type(cls, value: str) -> str:
        allowed = {"auto", "int8", "float16", "bfloat16", "float32"}
        lower = value.strip().lower()
        if lower not in allowed:
            raise ValueError(f"ASR_COMPUTE_TYPE must be one of {sorted(allowed)}")
        return lower

    @field_validator("asr_decoding_strategy")
    @classmethod
    def validate_asr_decoding_strategy(cls, value: str) -> str:
        allowed = {"ctc", "rnnt"}
        lower = value.strip().lower()
        if lower not in allowed:
            raise ValueError(f"ASR_DECODING_STRATEGY must be one of {sorted(allowed)}")
        return lower

    @field_validator("asr_indic_transcribe_variant")
    @classmethod
    def validate_indic_transcribe_variant(cls, value: str) -> str:
        allowed = {"core", "flex"}
        lower = value.strip().lower()
        if lower not in allowed:
            raise ValueError("ASR_INDIC_TRANSCRIBE_VARIANT must be 'core' or 'flex'")
        return lower

    @field_validator("llm_base_url")
    @classmethod
    def validate_llm_base_url(cls, value: str) -> str:
        parsed = urlparse(value.strip())
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            raise ValueError("LLM_BASE_URL must be a valid http:// or https:// URL")
        if parsed.username or parsed.password:
            raise ValueError("LLM_BASE_URL must not embed credentials in the URL")
        return value.strip().rstrip("/")

    @field_validator("default_region_code")
    @classmethod
    def validate_region_code(cls, value: str) -> str:
        cleaned = value.strip().upper()
        if not cleaned or len(cleaned) > 8:
            raise ValueError("DEFAULT_REGION_CODE must be a 2-8 character region code")
        return cleaned

    @property
    def cors_origin_list(self) -> List[str]:
        origins = [
            origin.strip().rstrip("/")
            for origin in self.cors_origins.split(",")
            if origin.strip() and origin.strip() != "*"
        ]
        return origins


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
