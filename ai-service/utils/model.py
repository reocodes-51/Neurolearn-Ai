import json
import os
import joblib
import pandas as pd

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "model-training", "models"))
MODEL_PATH = os.path.join(MODELS_DIR, "dyslexia_model.pkl")
METRICS_PATH = os.path.join(MODELS_DIR, "model_metrics.json")

_model = None
_metrics_cache = None


def _get_model():
    global _model
    if _model is None:
        _model = joblib.load(MODEL_PATH)
    return _model


def get_model_info() -> dict:
    global _metrics_cache
    if _metrics_cache is not None:
        return _metrics_cache
    if os.path.exists(METRICS_PATH):
        with open(METRICS_PATH, "r", encoding="utf-8") as f:
            _metrics_cache = json.load(f)
            return _metrics_cache
    return {}


def _build_top_factors(row: dict, risk_level: str) -> list[str]:
    factors = []
    if row["ocr_accuracy"] < 70:
        factors.append(f"Low text/recognition accuracy ({row['ocr_accuracy']}%)")
    elif row["ocr_accuracy"] >= 85:
        factors.append(f"High text/recognition accuracy ({row['ocr_accuracy']}%)")

    if row["missing_words"] >= 3:
        factors.append(f"Elevated omitted words ({row['missing_words']})")
    if row["extra_words"] >= 4:
        factors.append(f"Frequent extra/substituted words ({row['extra_words']})")
    if row["ink_density"] < 0.11:
        factors.append(f"Low handwriting ink density ({row['ink_density']})")
    if row["contours"] < 130:
        factors.append(f"Fewer distinct stroke contours ({row['contours']})")

    if not factors:
        factors.append(f"Balanced reading/writing feature profile ({risk_level} risk)")
    return factors[:3]


def predict_risk(features: dict, analysis: dict) -> dict:
    model = _get_model()

    row = {
        "ocr_accuracy": float(analysis["accuracy"]),
        "missing_words": int(len(analysis["missingWords"])),
        "extra_words": int(len(analysis["extraWords"])),
        "ink_density": float(features["inkDensity"]),
        "contours": int(features["contours"]),
    }
    data = pd.DataFrame([row])

    prediction = str(model.predict(data)[0])
    probabilities_arr = model.predict_proba(data)[0]
    classes = [str(c) for c in model.classes_]
    probabilities = {
        cls: round(float(prob) * 100, 2)
        for cls, prob in zip(classes, probabilities_arr)
    }
    confidence = round(max(probabilities_arr) * 100, 2)

    info = get_model_info()
    importances = info.get("feature_importances_pct", {})

    return {
        "riskLevel": prediction,
        "confidence": confidence,
        "probabilities": probabilities,
        "featureImportances": importances,
        "topFactors": _build_top_factors(row, prediction),
        "disclaimer": "Screening estimate only — not a medical diagnosis. Consult a qualified specialist for clinical evaluation.",
    }