# NeuroLearn AI

> Early Dyslexia Risk Screening & Personalized Learning Platform

[![CI](https://github.com/reocodes-51/Neurolearn-Ai/actions/workflows/ci.yml/badge.svg)](https://github.com/reocodes-51/Neurolearn-Ai/actions/workflows/ci.yml)

> **Medical & Ethical Disclaimer:** NeuroLearn AI is an **educational risk-screening aid**, **not** a medical or clinical diagnosis. It estimates dyslexia-risk indicators from reading and handwriting tasks. Always consult a qualified educational psychologist, speech-language pathologist, or medical specialist for formal diagnosis.

---

## Architecture Overview

NeuroLearn AI is a 3-tier full-stack application:

1. **Frontend (`frontend/`)**: React + Vite + Recharts SPA with **3 role-based dashboards**:
   - **Student Dashboard**: Take reading & handwriting assessments, view screening history and progress over time.
   - **Teacher Dashboard**: Class-wide student screening table, risk distribution, and **ML feature importance explainability chart**.
   - **Parent Dashboard**: Linked child's progress over time and **Export / Print PDF screening report**.
2. **Backend API (`backend/`)**: Node.js + Express + MongoDB with JWT authentication, **backend-enforced RBAC** (`student`, `teacher`, `parent`), bcrypt password hashing, and login rate limiting.
3. **AI & ML Microservice (`ai-service/` & `model-training/`)**: FastAPI + scikit-learn + OpenCV + EasyOCR + `faster-whisper`:
   - **Reading Analysis (`/analyze-audio`, `/analyze-reading`)**: Records speech, transcribes with `faster-whisper` (`tiny`, CPU `int8`), and computes **Word Error Rate (WER)**, **Words Per Minute (WPM)**, omitted/extra words, and processing latency.
   - **Handwriting & Risk Screening (`/predict`, `/jobs/predict`)**: Preprocesses handwriting images with OpenCV, extracts `ink_density` and `contours`, runs EasyOCR, and predicts `Low` / `Medium` / `High` risk with class probabilities and top contributing factors.

---

## ML Model Evaluation & Dataset Disclosure

### Dataset Source
The baseline model is trained on a **synthetic dataset of 1,200 samples** (`model-training/generate_training_data.py`) generated using overlapping Gaussian/Poisson distributions across 5 features (`ocr_accuracy`, `missing_words`, `extra_words`, `ink_density`, `contours`) to simulate screening variance across three risk tiers:
- `Low`: 480 samples (40.0%)
- `Medium`: 390 samples (32.5%)
- `High`: 330 samples (27.5%)

> **Note:** Because clinical pediatric datasets require institutional ethics approval, this repository uses a documented synthetic baseline for reproducible benchmarking and demo deployment.

### 5-Fold Stratified Cross-Validation & Holdout Test Results (`model-training/train.py`)

| Model | 5-Fold CV Accuracy | 5-Fold CV Macro F1 | Holdout High-Risk Recall |
| :--- | :---: | :---: | :---: |
| **Logistic Regression (Baseline)** | **97.17%** | **97.16%** | 98.48% |
| **Gradient Boosting** | 95.67% | 95.76% | **100.0%** |
| **Random Forest** | 95.50% | 95.58% | **100.0%** |

**Random Forest Feature Importances:**
- `ocr_accuracy`: **37.13%**
- `contours`: **26.27%**
- `ink_density`: **21.78%**
- `extra_words`: **8.76%**
- `missing_words`: **6.05%**

---

## Privacy, Safety & Consent

- **Explicit Consent:** Registration requires acknowledging the screening disclaimer and consenting to educational voice/handwriting processing.
- **No Raw Media Persistence in AI Service:** Uploaded audio and handwriting images are stored in temporary files only during inference and deleted immediately in `finally` blocks.
- **RBAC Enforcement:** Every protected endpoint validates JWT tokens and enforces role permissions (`401` unauthenticated, `403` unauthorized). Password hashes are excluded from all API responses.

---

## Running & Deploying

### Option 1: Docker Compose (Full Stack)

```bash
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000`
- AI Service (FastAPI Swagger): `http://localhost:8000/docs`

### Option 2: Cloud Deployment (Vercel + Render + MongoDB Atlas)

1. **Database:** Create a free cluster on MongoDB Atlas and copy `MONGO_URI`.
2. **AI Service (Render / Railway):** Deploy `ai-service/Dockerfile` (root context `.`). Set `CORS_ORIGINS` to your frontend URL.
3. **Backend (Render / Railway):** Deploy `backend/`. Set `MONGO_URI`, `JWT_SECRET`, `AI_SERVICE_URL`, and `CORS_ORIGINS` (see `backend/.env.example`).
4. **Frontend (Vercel):** Deploy `frontend/` with `VITE_API_URL` and `VITE_AI_API_URL` (see `frontend/.env.example`).

---

## Running Tests

```bash
# Backend RBAC tests
cd backend && npm test

# AI service tests
PYTHONPATH=ai-service pytest ai-service/tests

# Frontend production build
cd frontend && npm run build
```

---

## Team
- Rajyavardhan Singh Rathore
- Bhavya Vaish
