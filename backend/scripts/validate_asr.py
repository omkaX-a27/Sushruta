"""
Local CPU/GPU validation utility for Sushruta's offline Speech Recognition module.

Usage (from backend/):
    python scripts/validate_asr.py
    python scripts/validate_asr.py --audio path/to/test_clip.wav --language hi
    python scripts/validate_asr.py --synthetic-smoke --language en
"""

from __future__ import annotations

import argparse
import asyncio
import ctypes
import importlib.metadata
import io
import os
import platform
import sys
import time
import wave
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))


def _pkg_version(dist_name: str) -> Optional[str]:
    try:
        return importlib.metadata.version(dist_name)
    except importlib.metadata.PackageNotFoundError:
        return None


def _get_memory_gb() -> Tuple[Optional[float], Optional[float]]:
    """Return (total_ram_gb, available_ram_gb) without requiring external packages."""
    system = platform.system()
    if system == "Windows":
        class MEMORYSTATUSEX(ctypes.Structure):
            _fields_ = [
                ("dwLength", ctypes.c_ulong),
                ("dwMemoryLoad", ctypes.c_ulong),
                ("ullTotalPhys", ctypes.c_ulonglong),
                ("ullAvailPhys", ctypes.c_ulonglong),
                ("ullTotalPageFile", ctypes.c_ulonglong),
                ("ullAvailPageFile", ctypes.c_ulonglong),
                ("ullTotalVirtual", ctypes.c_ulonglong),
                ("ullAvailVirtual", ctypes.c_ulonglong),
                ("sullAvailExtendedVirtual", ctypes.c_ulonglong),
            ]

        stat = MEMORYSTATUSEX()
        stat.dwLength = ctypes.sizeof(MEMORYSTATUSEX)
        if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(stat)):  # type: ignore[attr-defined]
            gb = 1024 ** 3
            return round(stat.ullTotalPhys / gb, 2), round(stat.ullAvailPhys / gb, 2)
    elif system == "Linux":
        meminfo = Path("/proc/meminfo")
        if meminfo.is_file():
            data: Dict[str, int] = {}
            for line in meminfo.read_text(encoding="utf-8").splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    parts = v.strip().split()
                    if parts and parts[0].isdigit():
                        data[k] = int(parts[0])  # kB
            if "MemTotal" in data:
                total = round(data["MemTotal"] / (1024 ** 2), 2)
                avail_kb = data.get("MemAvailable", data.get("MemFree", 0))
                avail = round(avail_kb / (1024 ** 2), 2)
                return total, avail
    return None, None


def _get_process_rss_mb() -> Optional[float]:
    """Return current process RSS in MB on Windows or Linux."""
    system = platform.system()
    if system == "Windows":
        class PROCESS_MEMORY_COUNTERS(ctypes.Structure):
            _fields_ = [
                ("cb", ctypes.c_ulong),
                ("PageFaultCount", ctypes.c_ulong),
                ("PeakWorkingSetSize", ctypes.c_size_t),
                ("WorkingSetSize", ctypes.c_size_t),
                ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
                ("QuotaPagedPoolUsage", ctypes.c_size_t),
                ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
                ("QuotaNonPagedPoolUsage", ctypes.c_size_t),
                ("PagefileUsage", ctypes.c_size_t),
                ("PeakPagefileUsage", ctypes.c_size_t),
            ]

        counters = PROCESS_MEMORY_COUNTERS()
        counters.cb = ctypes.sizeof(PROCESS_MEMORY_COUNTERS)
        handle = ctypes.windll.kernel32.GetCurrentProcess()  # type: ignore[attr-defined]
        if ctypes.windll.psapi.GetProcessMemoryInfo(  # type: ignore[attr-defined]
            handle, ctypes.byref(counters), counters.cb
        ):
            return round(counters.WorkingSetSize / (1024 ** 2), 2)
    elif system == "Linux":
        status_file = Path("/proc/self/status")
        if status_file.is_file():
            for line in status_file.read_text(encoding="utf-8").splitlines():
                if line.startswith("VmRSS:"):
                    parts = line.split()
                    if len(parts) >= 2 and parts[1].isdigit():
                        return round(int(parts[1]) / 1024, 2)
    return None


def _check_gpu_status() -> Dict[str, Any]:
    ct2_cuda = 0
    torch_cuda = False
    try:
        import ctranslate2  # type: ignore

        ct2_cuda = int(ctranslate2.get_cuda_device_count())
    except Exception:
        pass
    try:
        import torch  # type: ignore

        torch_cuda = bool(torch.cuda.is_available())
    except Exception:
        pass
    return {
        "ctranslate2_cuda_devices": ct2_cuda,
        "torch_cuda_available": torch_cuda,
        "cpu_only": ct2_cuda == 0 and not torch_cuda,
    }


def _build_silent_wav_bytes(duration_seconds: float = 1.0, sample_rate: int = 16000) -> bytes:
    """Generate a tiny in-memory silent 16 kHz mono WAV clip (zero user data)."""
    buf = io.BytesIO()
    num_frames = int(duration_seconds * sample_rate)
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(b"\x00\x00" * num_frames)
    return buf.getvalue()


def _infer_content_type(path: Path) -> str:
    ext = path.suffix.lower()
    mapping = {
        ".wav": "audio/wav",
        ".mp3": "audio/mpeg",
        ".mpeg": "audio/mpeg",
        ".webm": "audio/webm",
        ".ogg": "audio/ogg",
        ".opus": "audio/ogg",
        ".mp4": "audio/mp4",
        ".m4a": "audio/x-m4a",
        ".flac": "audio/flac",
    }
    return mapping.get(ext, "audio/wav")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Validate Sushruta local ASR configuration, hardware, weights, and inference."
    )
    parser.add_argument(
        "--audio",
        type=str,
        default=None,
        help="Path to a short local test recording (WAV/MP3/OGG/WEBM/FLAC).",
    )
    parser.add_argument(
        "--language",
        type=str,
        default="auto",
        help="Language hint (e.g., auto, en, hi, bn). Defaults to auto.",
    )
    parser.add_argument(
        "--synthetic-smoke",
        action="store_true",
        help="Run a silent 1s 16 kHz WAV smoke check if no --audio file is supplied.",
    )
    args = parser.parse_args()

    print("=== 1. System & Hardware Check ===")
    print(f"Python:        {sys.version.split()[0]} ({platform.platform()})")
    print(f"CPU Cores:     {os.cpu_count() or 'unknown'} logical threads")
    total_ram, avail_ram = _get_memory_gb()
    if total_ram is not None:
        print(f"System RAM:    {avail_ram} GB available / {total_ram} GB total")
        if total_ram <= 8.5:
            print("Note:          <= 8 GB RAM detected; prefer faster-whisper small/base with int8 on CPU.")
    else:
        print("System RAM:    unavailable on this platform")

    gpu = _check_gpu_status()
    print(
        f"Accelerators:  CTranslate2 CUDA={gpu['ctranslate2_cuda_devices']}, "
        f"PyTorch CUDA={gpu['torch_cuda_available']} (CPU-only={gpu['cpu_only']})"
    )

    print("\n=== 2. Dependency Versions ===")
    base_pkgs = ("fastapi", "pydantic", "pydantic-settings", "uvicorn", "httpx", "pytest", "pytest-asyncio")
    asr_pkgs = ("faster-whisper", "ctranslate2", "av", "torch", "torchaudio", "transformers", "onnxruntime")
    missing_base = []
    for pkg in base_pkgs:
        ver = _pkg_version(pkg)
        print(f"  {pkg:<18} {ver or 'MISSING'}")
        if not ver:
            missing_base.append(pkg)

    print("ASR Optional Runtimes:")
    for pkg in asr_pkgs:
        ver = _pkg_version(pkg)
        print(f"  {pkg:<18} {ver or 'not installed'}")

    if missing_base:
        print(
            "\n[ERROR] Missing base backend packages: "
            + ", ".join(missing_base)
            + "\nInstall them with: pip install -r requirements-dev.txt"
        )
        return 1

    from app.core.config import get_settings
    from app.core.exceptions import SushrutaBaseException
    from app.modules.speech_recognition import SpeechRecognitionService

    get_settings.cache_clear()
    settings = get_settings()

    print("\n=== 3. ASR Configuration & Model Path Check ===")
    print(f"ASR_PROVIDER:          {settings.asr_provider}")
    print(f"ASR_MODEL_PATH:        {settings.asr_model_path or '(unset)'}")
    print(f"ASR_FALLBACK_PROVIDER: {settings.asr_fallback_provider}")
    print(f"ASR_FALLBACK_PATH:     {settings.asr_fallback_model_path or '(unset)'}")
    print(f"ASR_DEVICE:            {settings.asr_device}")
    print(f"ASR_COMPUTE_TYPE:      {settings.asr_compute_type}")
    print(f"ASR_CPU_THREADS:       {settings.asr_cpu_threads}")
    print(f"ASR_MAX_AUDIO_MB:      {settings.asr_max_audio_mb}")
    print(f"ASR_ALLOW_DOWNLOAD:    {settings.asr_allow_auto_download}")

    try:
        service = SpeechRecognitionService(settings)
    except SushrutaBaseException as exc:
        print(f"\n[ERROR] Provider initialization failed: {exc.message}")
        return 1

    caps = service.capabilities()
    if caps is None:
        print(
            "\n[ERROR] ASR_PROVIDER is unconfigured. Set ASR_PROVIDER and ASR_MODEL_PATH "
            "in backend/.env before running live local transcription."
        )
        return 1

    print(
        f"Provider Caps:         provider={caps.provider}, license={caps.license}, "
        f"device={caps.device}, auto_lang={caps.supports_language_detection}, "
        f"model_ready={caps.model_ready}"
    )

    if caps.requires_local_model_path and not caps.model_ready:
        print(
            "\n[ERROR] Local model files are missing or incomplete at ASR_MODEL_PATH.\n"
            "Verify the directory exists and contains required weights (e.g. model.bin + config.json)."
        )
        return 1

    if not args.audio and not args.synthetic_smoke:
        print(
            "\n[OK] Environment and local model files validated.\n"
            "Inference skipped: supply a short local recording via --audio <path> "
            "or pass --synthetic-smoke for a 1s silent WAV decoder test."
        )
        return 0

    if args.audio:
        audio_path = Path(args.audio).expanduser().resolve()
        if not audio_path.is_file():
            print(f"\n[ERROR] Audio file not found: {audio_path}")
            return 1
        audio_bytes = audio_path.read_bytes()
        filename = audio_path.name
        content_type = _infer_content_type(audio_path)
    else:
        print("\n[INFO] Using ephemeral 1.0s 16 kHz silent WAV (--synthetic-smoke).")
        audio_bytes = _build_silent_wav_bytes()
        filename = "synthetic_smoke.wav"
        content_type = "audio/wav"

    print("\n=== 4. Local Inference Test ===")
    rss_before = _get_process_rss_mb()
    started = time.perf_counter()
    try:
        result = asyncio.run(
            service.transcribe(
                audio_bytes=audio_bytes,
                filename=filename,
                content_type=content_type,
                language_hint=args.language,
            )
        )
    except SushrutaBaseException as exc:
        print(f"[ERROR] Transcription failed ({exc.code}): {exc.message}")
        return 1

    wall_ms = round((time.perf_counter() - started) * 1000, 2)
    rss_after = _get_process_rss_mb()

    print(f"Status:              {result.status}")
    print(f"Provider:            {result.provider} (fallback_used={result.fallback_used})")
    print(f"Detected Language:   {result.detected_language} (prob={result.language_probability})")
    print(f"Audio Duration (s):  {result.duration_seconds}")
    print(f"Processing Time:     {result.processing_duration_ms} ms (wall={wall_ms} ms)")
    print(f"Transcript:          {result.transcript!r}")
    if rss_before is not None and rss_after is not None:
        print(f"Process RSS Memory:  {rss_before} MB -> {rss_after} MB (delta={round(rss_after - rss_before, 2)} MB)")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
