"""Prepare English speech data for the unified site's staging directory."""
import json
from pathlib import Path

SPEECH_LESSONS = ("cuddy", "feifei", "jobs", "robinson", "urban")
PREFIX = b"window.LESSON="


def parse(data: bytes) -> dict:
    if not data.startswith(PREFIX):
        raise ValueError("Expected a window.LESSON speech assignment")
    return json.loads(data[len(PREFIX):].strip().removesuffix(b";"))


def asset_bytes(path: Path) -> bytes:
    """Keep the original timings in Git but ship only the player's sentence cues."""
    lesson = parse(path.read_bytes())
    # Vocabulary also uses "w" for the word itself. Only strip sentence arrays.
    for sentence in lesson["sentences"]:
        if isinstance(sentence.get("w"), list):
            del sentence["w"]
    payload = json.dumps(lesson, ensure_ascii=False, separators=(",", ":"))
    return PREFIX + payload.encode("utf-8") + b";"
