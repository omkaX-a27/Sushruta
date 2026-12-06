from datetime import datetime, timezone
from typing import List, Literal
from pydantic import BaseModel, Field


class ConversationTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str
    timestamp: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )


class ConversationSession(BaseModel):
    session_id: str
    allow_persistent_memory: bool = False
    turns: List[ConversationTurn] = Field(default_factory=list)
    updated_at: datetime = Field(
        default_factory=lambda: datetime.now(timezone.utc)
    )
