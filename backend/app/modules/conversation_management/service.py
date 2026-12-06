import re
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional
from uuid import uuid4

from app.core.config import Settings
from app.core.exceptions import ResourceNotFoundException, ValidationException
from app.modules.conversation_management.schemas import (
    ConversationSession,
    ConversationTurn,
)

_SESSION_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{8,128}$")


class ConversationManager:
    """Privacy-first, TTL-bounded, capacity-capped in-memory conversation session manager."""

    def __init__(self, settings: Settings) -> None:
        self._ttl = timedelta(seconds=settings.session_ttl_seconds)
        self._max_turns = settings.max_history_turns
        self._max_sessions = settings.max_sessions
        self._sessions: Dict[str, ConversationSession] = {}

    def resolve_session_id(self, session_id: Optional[str]) -> str:
        if session_id and session_id.strip():
            cleaned = session_id.strip()
            if not _SESSION_ID_PATTERN.fullmatch(cleaned):
                raise ValidationException(
                    "Invalid session_id format.",
                    details={"field": "session_id"},
                )
            return cleaned
        return str(uuid4())

    def get_history(self, session_id: str) -> List[ConversationTurn]:
        self._purge_expired()
        session = self._sessions.get(session_id)
        if not session:
            return []
        return list(session.turns)

    def record_exchange(
        self,
        *,
        session_id: str,
        user_message: str,
        assistant_reply: str,
        allow_persistent_memory: bool,
    ) -> bool:
        """Persist turns ONLY when explicit per-request user consent is True."""
        self._purge_expired()
        if allow_persistent_memory is not True:
            return False

        now = datetime.now(timezone.utc)
        session = self._sessions.get(session_id)
        if session is None:
            if len(self._sessions) >= self._max_sessions:
                oldest_sid = min(
                    self._sessions,
                    key=lambda sid: self._sessions[sid].updated_at,
                )
                del self._sessions[oldest_sid]
            session = ConversationSession(
                session_id=session_id,
                allow_persistent_memory=True,
                updated_at=now,
            )
            self._sessions[session_id] = session

        session.turns.append(
            ConversationTurn(role="user", content=user_message, timestamp=now)
        )
        session.turns.append(
            ConversationTurn(role="assistant", content=assistant_reply, timestamp=now)
        )
        max_messages = self._max_turns * 2
        if len(session.turns) > max_messages:
            session.turns = session.turns[-max_messages:]
        session.updated_at = now
        return True

    def delete_session(self, session_id: str) -> None:
        self._purge_expired()
        if not _SESSION_ID_PATTERN.fullmatch(session_id):
            raise ValidationException(
                "Invalid session_id format.",
                details={"field": "session_id"},
            )
        if session_id not in self._sessions:
            raise ResourceNotFoundException(
                f"Session '{session_id}' was not found or has already expired."
            )
        del self._sessions[session_id]

    def _purge_expired(self) -> None:
        cutoff = datetime.now(timezone.utc) - self._ttl
        expired = [
            sid
            for sid, session in self._sessions.items()
            if session.updated_at < cutoff
        ]
        for sid in expired:
            del self._sessions[sid]
