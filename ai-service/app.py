import os
import shutil
import uuid
from typing import Optional

from fastapi import BackgroundTasks, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from utils.csv_logger import save_training_data
from utils.feature_extraction import extract_features
from utils.image_processing import preprocess_image
from utils.model import get_model_info, predict_risk
from utils.ocr import extract_text
from utils.speech import transcribe_audio
from utils.text_analysis import analyze_text

ALLOWED_IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp"}
ALLOWED_AUDIO_EXTS = {".wav", ".webm", ".mp3", ".m4a", ".ogg"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024  # 10 MB
MAX_AUDIO_BYTES = 15 * 1024 * 1024  # 15 MB

UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "temp_uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

cors_env = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174")
allowed_origins = [origin.strip() for origin in cors_env.split(",") if origin.strip()]

app = FastAPI(
    title="NeuroLearn AI Service",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory background job store
_jobs: dict[str, dict] = {}


class ReadingRequest(BaseModel):
    text: str
    expected_text: Optional[str] = None
    duration_seconds: Optional[float] = None


def _safe_temp_path(filename: str, allowed_exts: set[str]) -> str:
    ext = os.path.splitext(filename or "")[1].lower()
    if ext not in allowed_exts:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {sorted(allowed_exts)}",
        )
    return os.path.join(UPLOAD_FOLDER, f"{uuid.uuid4().hex}{ext}")


async def _save_upload_with_limit(upload: UploadFile, dest_path: str, max_bytes: int) -> None:
    size = 0
    with open(dest_path, "wb") as buffer:
        while chunk := await upload.read(1024 * 256):
            size += len(chunk)
            if size > max_bytes:
                buffer.close()
                if os.path.exists(dest_path):
                    os.remove(dest_path)
                raise HTTPException(status_code=413, detail="Uploaded file exceeds size limit.")
            buffer.write(chunk)


def _run_image_pipeline(file_path: str, original_filename: str) -> dict:
    processed_image = preprocess_image(file_path)
    features = extract_features(processed_image)
    text = extract_text(file_path)
    analysis = analyze_text(text)
    prediction = predict_risk(features, analysis)
    save_training_data(analysis, features)
    return {
        "success": True,
        "filename": original_filename,
        "ocrText": text,
        "analysis": analysis,
        "features": features,
        "prediction": prediction,
    }


def _process_job(job_id: str, file_path: str, original_filename: str) -> None:
    try:
        _jobs[job_id]["status"] = "processing"
        result = _run_image_pipeline(file_path, original_filename)
        _jobs[job_id]["status"] = "completed"
        _jobs[job_id]["result"] = result
    except Exception as exc:
        _jobs[job_id]["status"] = "failed"
        _jobs[job_id]["error"] = str(exc)
    finally:
        if os.path.exists(file_path):
            os.remove(file_path)


@app.get("/")
def home():
    return {
        "status": "running",
        "service": "NeuroLearn AI Service",
        "version": "2.0.0",
    }


@app.get("/model-info")
def model_info():
    info = get_model_info()
    if not info:
        raise HTTPException(status_code=404, detail="Model metrics not found. Run train.py first.")
    return {"success": True, "metrics": info}


@app.post("/analyze-reading")
def analyze_reading(data: ReadingRequest):
    result = analyze_text(
        data.text,
        expected_text=data.expected_text,
        duration_seconds=data.duration_seconds,
    )
    return {
        "success": True,
        "analysis": result,
    }


@app.post("/analyze-audio")
async def analyze_audio(
    file: UploadFile = File(...),
    expected_text: Optional[str] = Form(default=None),
    duration_seconds: Optional[float] = Form(default=None),
    language: Optional[str] = Form(default="en"),
):
    file_path = _safe_temp_path(file.filename or "audio.webm", ALLOWED_AUDIO_EXTS)
    await _save_upload_with_limit(file, file_path, MAX_AUDIO_BYTES)

    try:
        speech_result = transcribe_audio(file_path, language=language)
        effective_duration = duration_seconds or speech_result.get("audioDurationSec") or None
        analysis = analyze_text(
            speech_result["text"],
            expected_text=expected_text,
            duration_seconds=effective_duration,
        )
        return {
            "success": True,
            "transcript": speech_result["text"],
            "language": speech_result["language"],
            "processingTimeSec": speech_result["processingTimeSec"],
            "whisperModel": speech_result["whisperModel"],
            "analysis": analysis,
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Audio analysis failed: {exc}")
    finally:
        if os.path.exists(file_path):
            os.remove(file_path)


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    file_path = _safe_temp_path(file.filename or "image.png", ALLOWED_IMAGE_EXTS)
    await _save_upload_with_limit(file, file_path, MAX_IMAGE_BYTES)

    try:
        return _run_image_pipeline(file_path, file.filename or "image.png")
    except Exception as exc:
        return {
            "success": False,
            "error": str(exc),
        }
    finally:
        if os.path.exists(file_path):
            os.remove(file_path)


@app.post("/jobs/predict")
async def submit_predict_job(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    file_path = _safe_temp_path(file.filename or "image.png", ALLOWED_IMAGE_EXTS)
    await _save_upload_with_limit(file, file_path, MAX_IMAGE_BYTES)

    job_id = uuid.uuid4().hex
    _jobs[job_id] = {"jobId": job_id, "status": "queued"}
    background_tasks.add_task(_process_job, job_id, file_path, file.filename or "image.png")
    return {"success": True, "jobId": job_id, "status": "queued"}


@app.get("/jobs/{job_id}")
def get_job_status(job_id: str):
    job = _jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job