import json
import os
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

FEATURE_COLUMNS = [
    "ocr_accuracy",
    "missing_words",
    "extra_words",
    "ink_density",
    "contours",
]
CLASS_LABELS = ["Low", "Medium", "High"]


def train_and_evaluate():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    data_path = os.path.join(base_dir, "dataset", "final_training_data.csv")
    models_dir = os.path.join(base_dir, "models")
    os.makedirs(models_dir, exist_ok=True)

    df = pd.read_csv(data_path)
    X = df[FEATURE_COLUMNS]
    y = df["risk"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    candidates = {
        "LogisticRegression": Pipeline([
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)),
        ]),
        "RandomForest": RandomForestClassifier(
            n_estimators=200,
            max_depth=8,
            min_samples_leaf=3,
            class_weight="balanced",
            random_state=42,
        ),
        "GradientBoosting": GradientBoostingClassifier(
            n_estimators=150,
            learning_rate=0.08,
            max_depth=4,
            random_state=42,
        ),
    }

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    scoring = {
        "accuracy": "accuracy",
        "precision_macro": "precision_macro",
        "recall_macro": "recall_macro",
        "f1_macro": "f1_macro",
    }

    comparison = {}
    best_name = None
    best_score = -1.0
    best_estimator = None

    for name, estimator in candidates.items():
        cv_results = cross_validate(estimator, X, y, cv=cv, scoring=scoring)
        estimator.fit(X_train, y_train)
        y_pred = estimator.predict(X_test)

        report_dict = classification_report(
            y_test, y_pred, labels=CLASS_LABELS, output_dict=True, zero_division=0
        )
        cm = confusion_matrix(y_test, y_pred, labels=CLASS_LABELS).tolist()

        cv_f1 = float(np.mean(cv_results["test_f1_macro"]))
        comparison[name] = {
            "cv_5fold": {
                "accuracy": round(float(np.mean(cv_results["test_accuracy"])) * 100, 2),
                "precision_macro": round(float(np.mean(cv_results["test_precision_macro"])) * 100, 2),
                "recall_macro": round(float(np.mean(cv_results["test_recall_macro"])) * 100, 2),
                "f1_macro": round(cv_f1 * 100, 2),
            },
            "holdout_test": {
                "accuracy": round(float(accuracy_score(y_test, y_pred)) * 100, 2),
                "precision_macro": round(float(precision_score(y_test, y_pred, average="macro", zero_division=0)) * 100, 2),
                "recall_macro": round(float(recall_score(y_test, y_pred, average="macro", zero_division=0)) * 100, 2),
                "f1_macro": round(float(f1_score(y_test, y_pred, average="macro", zero_division=0)) * 100, 2),
                "high_risk_recall": round(float(report_dict["High"]["recall"]) * 100, 2),
                "high_risk_f1": round(float(report_dict["High"]["f1-score"]) * 100, 2),
                "confusion_matrix": {
                    "labels": CLASS_LABELS,
                    "matrix": cm,
                },
            },
        }

        if cv_f1 > best_score:
            best_score = cv_f1
            best_name = name
            best_estimator = estimator

    # Fit RandomForest on full training split for feature importance (or best model if tree-based)
    rf_model = candidates["RandomForest"]
    importances = {
        feat: round(float(imp) * 100, 2)
        for feat, imp in zip(FEATURE_COLUMNS, rf_model.feature_importances_)
    }
    sorted_importances = dict(
        sorted(importances.items(), key=lambda item: item[1], reverse=True)
    )

    # Save best model
    model_path = os.path.join(models_dir, "dyslexia_model.pkl")
    joblib.dump(best_estimator, model_path)

    metrics_payload = {
        "dataset": {
            "source": "Synthetic baseline (Gaussian distributions with inter-class overlap)",
            "total_samples": int(len(df)),
            "class_distribution": {k: int(v) for k, v in df["risk"].value_counts().to_dict().items()},
            "train_size": int(len(X_train)),
            "test_size": int(len(X_test)),
            "features": FEATURE_COLUMNS,
        },
        "selected_model": best_name,
        "models": comparison,
        "feature_importances_pct": sorted_importances,
    }

    metrics_path = os.path.join(models_dir, "model_metrics.json")
    with open(metrics_path, "w", encoding="utf-8") as f:
        json.dump(metrics_payload, f, indent=2)

    print("\n========== 5-FOLD CV & TEST RESULTS ==========")
    print(f"Dataset: {len(df)} samples | Selected Model: {best_name}")
    for name, m in comparison.items():
        cv_m = m["cv_5fold"]
        te_m = m["holdout_test"]
        print(
            f"- {name:18s} | CV Acc: {cv_m['accuracy']}% | CV F1: {cv_m['f1_macro']}% | "
            f"Test High-Risk Recall: {te_m['high_risk_recall']}%"
        )
    print("\nFeature Importances (%):", sorted_importances)
    print(f"\nSaved model to {model_path}")
    print(f"Saved metrics to {metrics_path}")


if __name__ == "__main__":
    train_and_evaluate()