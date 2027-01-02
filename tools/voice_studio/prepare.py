"""Fetch the speech model once. No user audio or other user data is sent."""
from pathlib import Path
from faster_whisper import WhisperModel

root=Path("/ai/mechmind-voice/state")
ready=root/"ready"
failed=root/"failed"
failed.unlink(missing_ok=True)
if not ready.exists():
    try:
        model=WhisperModel("large-v3", device="cpu", compute_type="int8", cpu_threads=10)
        ready.touch()
    except Exception as exc:
        failed.touch()
        raise SystemExit("Whisper download/load failed: "+type(exc).__name__)
