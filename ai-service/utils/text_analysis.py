import re
from typing import Optional

DEFAULT_PASSAGE = (
    "The quick brown fox jumps over the lazy dog. "
    "Reading every day improves vocabulary, pronunciation, "
    "and confidence. Practice makes learning easier."
)


def _normalize_words(text: str) -> list[str]:
    cleaned = re.sub(r"[^\w\s]", "", (text or "").lower())
    return [w for w in cleaned.split() if w]


def _word_levenshtein(ref: list[str], hyp: list[str]) -> int:
    if not ref:
        return len(hyp)
    if not hyp:
        return len(ref)

    prev = list(range(len(hyp) + 1))
    for i, r_word in enumerate(ref, start=1):
        curr = [i]
        for j, h_word in enumerate(hyp, start=1):
            cost = 0 if r_word == h_word else 1
            curr.append(min(
                prev[j] + 1,      # deletion
                curr[j - 1] + 1,  # insertion
                prev[j - 1] + cost,  # substitution
            ))
        prev = curr
    return prev[-1]


def analyze_text(
    extracted_text: str,
    expected_text: Optional[str] = None,
    duration_seconds: Optional[float] = None,
) -> dict:
    """Compute WER, reading/OCR accuracy, WPM, and omitted/extra words."""
    reference = expected_text.strip() if expected_text and expected_text.strip() else DEFAULT_PASSAGE
    ref_words = _normalize_words(reference)
    hyp_words = _normalize_words(extracted_text)

    if not ref_words:
        wer = 0.0
    else:
        edits = _word_levenshtein(ref_words, hyp_words)
        wer = round(edits / len(ref_words), 4)

    accuracy = round(max(0.0, min(100.0, (1.0 - wer) * 100.0)), 2)

    hyp_set = set(hyp_words)
    ref_set = set(ref_words)
    missing_words = [w for w in ref_words if w not in hyp_set]
    extra_words = [w for w in hyp_words if w not in ref_set]

    wpm = None
    if duration_seconds and duration_seconds > 0:
        wpm = round((len(hyp_words) / duration_seconds) * 60.0, 1)

    if accuracy >= 85:
        fluency = "Strong"
    elif accuracy >= 65:
        fluency = "Moderate"
    else:
        fluency = "Needs Support"

    return {
        "accuracy": accuracy,
        "wer": wer,
        "werPercent": round(wer * 100, 2),
        "wpm": wpm,
        "wordCount": len(hyp_words),
        "expectedWordCount": len(ref_words),
        "fluency": fluency,
        "missingWords": missing_words,
        "extraWords": extra_words,
    }