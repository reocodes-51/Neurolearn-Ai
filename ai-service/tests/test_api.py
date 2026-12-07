from fastapi.testclient import TestClient

from app import app

client = TestClient(app)


def test_health():
    res = client.get("/")
    assert res.status_code == 200
    assert res.json()["status"] == "running"


def test_model_info():
    res = client.get("/model-info")
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is True
    assert "models" in data["metrics"]
    assert "feature_importances_pct" in data["metrics"]


def test_analyze_reading_exact_and_errors():
    res = client.post(
        "/analyze-reading",
        json={
            "text": "The quick brown fox jumps over the lazy dog.",
            "expected_text": "The quick brown fox jumps over the lazy dog.",
            "duration_seconds": 4.5,
        },
    )
    assert res.status_code == 200
    analysis = res.json()["analysis"]
    assert analysis["accuracy"] == 100.0
    assert analysis["wer"] == 0.0
    assert analysis["wpm"] == 120.0
    assert analysis["fluency"] == "Strong"

    res_err = client.post(
        "/analyze-reading",
        json={
            "text": "The brown fox over lazy dog",
            "expected_text": "The quick brown fox jumps over the lazy dog.",
        },
    )
    assert res_err.status_code == 200
    err_analysis = res_err.json()["analysis"]
    assert err_analysis["wer"] > 0
    assert "quick" in err_analysis["missingWords"]


def test_predict_rejects_invalid_extension():
    res = client.post(
        "/predict",
        files={"file": ("malware.exe", b"notanimage", "application/octet-stream")},
    )
    assert res.status_code == 400
