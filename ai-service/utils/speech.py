import os
import time
from typing import Optional

_whisper_model = None
_whisper_model_size = os.getenv("WHISPER_MODEL_SIZE", "tiny")


def _get_whisper_model():
    global _whisper_model
    if _whisper_model is None:
        from faster_whisper import WhisperModel

        _whisper_model = WhisperModel(
            _whisper_model_size,
            device="cpu",
            compute_type="int8",
        )
    return _whisper_model


def transcribe_audio(file_path: str, language: Optional[str] = "en") -> dict:
    """Transcribe an audio clip using faster-whisper and measure latency."""
    start = time.perf_counter()
    model = _get_whisper_model()

    segments, info = model.transcribe(
        file_path,
        language=language or None,
        vad_filter=True,
    )
    text_parts = [seg.text.strip() for seg in segments if seg.text.strip()]
    transcript = " ".join(text_parts).strip()
    elapsed = round(time.perf_counter() - start, 3)

    return {
        "text": transcript,
        "language": getattr(info, "language", language or "en"),
        "audioDurationSec": round(float(getattr(info, "duration", 0.0) or 0.0), 2),
        "processingTimeSec": elapsed,
        "whisperModel": _whisper_model_size,
    }
