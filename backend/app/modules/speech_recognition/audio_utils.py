import os
import re
import tempfile
from contextlib import contextmanager
from pathlib import Path
from typing import Iterator, Optional

from app.core.exceptions import ValidationException

ALLOWED_AUDIO_TYPES = {
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/mpeg",
    "audio/mp3",
    "audio/webm",
    "audio/ogg",
    "audio/mp4",
    "audio/x-m4a",
    "audio/flac",
}

ALLOWED_AUDIO_EXTENSIONS = {
    ".wav",
    ".mp3",
    ".mpeg",
    ".webm",
    ".ogg",
    ".opus",
    ".mp4",
    ".m4a",
    ".flac",
}

DEFAULT_MAX_AUDIO_BYTES = 15 * 1024 * 1024  # 15 MB

_DISALLOWED_NON_AUDIO_PREFIXES = (
    b"<html",
    b"<!doctype",
    b"%pdf",
    b"\x7felf",
    b"mz",
    b"pk\x03\x04",
)


def sanitize_filename(filename: Optional[str]) -> str:
    base = os.path.basename(filename or "audio-note")
    cleaned = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return cleaned[:80] or "audio-note"


def extract_safe_extension(filename: str) -> str:
    ext = Path(filename).suffix.lower()
    if ext in ALLOWED_AUDIO_EXTENSIONS:
        return ext
    return ".wav"


def validate_audio_upload(
    *,
    audio_bytes: bytes,
    filename: Optional[str],
    content_type: Optional[str],
    max_audio_bytes: int = DEFAULT_MAX_AUDIO_BYTES,
) -> str:
    """Validate audio upload payload without persisting anything to disk."""
    if not audio_bytes:
        raise ValidationException("Uploaded audio file is empty.")

    if len(audio_bytes) > max_audio_bytes:
        max_mb = max(1, max_audio_bytes // (1024 * 1024))
        raise ValidationException(
            f"Uploaded audio exceeds the {max_mb} MB maximum limit.",
            details={
                "max_bytes": max_audio_bytes,
                "received_bytes": len(audio_bytes),
            },
        )

    if content_type:
        base_mime = content_type.split(";", 1)[0].strip().lower()
        if base_mime not in ALLOWED_AUDIO_TYPES:
            raise ValidationException(
                f"Unsupported audio content type '{base_mime}'.",
                details={"allowed_types": sorted(ALLOWED_AUDIO_TYPES)},
            )

    safe_name = sanitize_filename(filename)
    ext = Path(safe_name).suffix.lower()
    if ext and ext not in ALLOWED_AUDIO_EXTENSIONS:
        raise ValidationException(
            f"Unsupported audio file extension '{ext}'.",
            details={"allowed_extensions": sorted(ALLOWED_AUDIO_EXTENSIONS)},
        )

    head = audio_bytes[:32].lstrip().lower()
    if any(head.startswith(prefix) for prefix in _DISALLOWED_NON_AUDIO_PREFIXES):
        raise ValidationException(
            "Uploaded file signature does not appear to be valid audio."
        )

    return safe_name


@contextmanager
def transient_audio_file(
    audio_bytes: bytes, *, extension: str = ".wav"
) -> Iterator[Path]:
    """Write uploaded bytes only to an ephemeral temp directory deleted immediately on exit."""
    safe_ext = extension if extension in ALLOWED_AUDIO_EXTENSIONS else ".wav"
    with tempfile.TemporaryDirectory(prefix="sushruta_asr_") as tmp_dir:
        tmp_path = Path(tmp_dir) / f"input{safe_ext}"
        tmp_path.write_bytes(audio_bytes)
        yield tmp_path
