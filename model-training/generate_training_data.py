import os
import numpy as np
import pandas as pd


def generate_dataset(n_samples: int = 1200, seed: int = 42) -> pd.DataFrame:
    """Generate a realistic synthetic screening dataset with overlapping class distributions.

    Note: This dataset is synthetically generated to simulate screening feature distributions
    (OCR/reading accuracy, missing words, extra words, ink density, and stroke contours)
    with realistic inter-class overlap and ~4% boundary noise.
    """
    rng = np.random.default_rng(seed)

    counts = {
        "Low": int(n_samples * 0.40),     # 480
        "Medium": int(n_samples * 0.325), # 390
        "High": n_samples - int(n_samples * 0.40) - int(n_samples * 0.325), # 330
    }

    rows = []

    # Low Risk: generally higher accuracy, fewer word errors, consistent ink/contours
    for _ in range(counts["Low"]):
        rows.append({
            "ocr_accuracy": float(np.clip(rng.normal(89.0, 6.5), 55.0, 100.0)),
            "missing_words": int(np.clip(rng.poisson(0.7), 0, 5)),
            "extra_words": int(np.clip(rng.poisson(0.9), 0, 6)),
            "ink_density": float(np.clip(rng.normal(0.21, 0.04), 0.08, 0.35)),
            "contours": int(np.clip(rng.normal(255, 45), 110, 400)),
            "risk": "Low",
        })

    # Medium Risk: moderate accuracy, noticeable omissions/insertions, overlapping tails
    for _ in range(counts["Medium"]):
        rows.append({
            "ocr_accuracy": float(np.clip(rng.normal(72.0, 8.5), 35.0, 95.0)),
            "missing_words": int(np.clip(rng.poisson(2.6), 0, 8)),
            "extra_words": int(np.clip(rng.poisson(3.1), 0, 10)),
            "ink_density": float(np.clip(rng.normal(0.145, 0.035), 0.05, 0.28)),
            "contours": int(np.clip(rng.normal(175, 40), 70, 310)),
            "risk": "Medium",
        })

    # High Risk: lower accuracy, frequent omissions/insertions, sparser/irregular strokes
    for _ in range(counts["High"]):
        rows.append({
            "ocr_accuracy": float(np.clip(rng.normal(48.0, 11.0), 10.0, 80.0)),
            "missing_words": int(np.clip(rng.poisson(5.8), 1, 14)),
            "extra_words": int(np.clip(rng.poisson(7.2), 1, 18)),
            "ink_density": float(np.clip(rng.normal(0.085, 0.03), 0.02, 0.20)),
            "contours": int(np.clip(rng.normal(105, 35), 25, 230)),
            "risk": "High",
        })

    df = pd.DataFrame(rows)
    df["ocr_accuracy"] = df["ocr_accuracy"].round(2)
    df["ink_density"] = df["ink_density"].round(4)

    # Shuffle rows
    df = df.sample(frac=1, random_state=seed).reset_index(drop=True)
    return df


if __name__ == "__main__":
    base_dir = os.path.dirname(os.path.abspath(__file__))
    dataset_dir = os.path.join(base_dir, "dataset")
    os.makedirs(dataset_dir, exist_ok=True)

    output_path = os.path.join(dataset_dir, "final_training_data.csv")
    df = generate_dataset()
    df.to_csv(output_path, index=False)

    print(f"Training dataset created at {output_path} ({len(df)} samples)")
    print(df["risk"].value_counts())