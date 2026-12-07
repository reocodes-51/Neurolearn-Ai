_reader = None


def _get_reader():
    global _reader
    if _reader is None:
        import easyocr

        _reader = easyocr.Reader(["en"], gpu=False)
    return _reader


def extract_text(image_path: str) -> str:
    """Extract handwritten text from image using EasyOCR (lazy-loaded)."""
    reader = _get_reader()
    result = reader.readtext(image_path)
    return " ".join(item[1] for item in result).strip()