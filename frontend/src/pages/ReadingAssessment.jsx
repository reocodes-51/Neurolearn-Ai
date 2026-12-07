import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/ReadingAssessment.css";
import { AI_API } from "../services/api";

const PASSAGE =
  "The quick brown fox jumps over the lazy dog. Reading every day improves vocabulary, pronunciation, and confidence. Practice makes learning easier.";

function ReadingAssessment() {
  const navigate = useNavigate();
  const student = JSON.parse(localStorage.getItem("student") || "null");

  const [transcript, setTranscript] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [recording, setRecording] = useState(false);
  const [loading, setLoading] = useState(false);
  const [processingSec, setProcessingSec] = useState(null);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const startTimeRef = useRef(null);
  const recognitionRef = useRef(null);

  const startRecording = async () => {
    setTranscript("");
    setAnalysis(null);
    setProcessingSec(null);
    startTimeRef.current = Date.now();

    // Start browser SpeechRecognition in parallel for live feedback + fallback
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = "en-US";
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = (event) => {
        let text = "";
        for (let i = 0; i < event.results.length; i++) {
          text += event.results[i][0].transcript + " ";
        }
        setTranscript(text.trim());
      };
      recognition.onerror = (err) => console.log("SpeechRecognition:", err.error);
      recognition.start();
      recognitionRef.current = recognition;
    }

    // Start MediaRecorder for Whisper backend analysis
    if (navigator.mediaDevices?.getUserMedia && window.MediaRecorder) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        audioChunksRef.current = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) audioChunksRef.current.push(e.data);
        };
        recorder.start();
        mediaRecorderRef.current = recorder;
        setRecording(true);
      } catch (err) {
        console.warn("Microphone MediaRecorder unavailable, using SpeechRecognition:", err);
        setRecording(true);
      }
    } else if (SpeechRecognition) {
      setRecording(true);
    } else {
      alert("Neither microphone recording nor Speech Recognition is supported in this browser.");
    }
  };

  const stopRecording = async () => {
    setRecording(false);
    const durationSeconds = startTimeRef.current
      ? Math.max(1, (Date.now() - startTimeRef.current) / 1000)
      : null;

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    setLoading(true);
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        const audioBlob = await new Promise((resolve) => {
          mediaRecorderRef.current.onstop = () => {
            resolve(new Blob(audioChunksRef.current, { type: "audio/webm" }));
          };
          mediaRecorderRef.current.stop();
          mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
        });

        try {
          const formData = new FormData();
          formData.append("file", audioBlob, "reading.webm");
          formData.append("expected_text", PASSAGE);
          if (durationSeconds) formData.append("duration_seconds", String(durationSeconds));

          const res = await AI_API.post("/analyze-audio", formData, {
            headers: { "Content-Type": "multipart/form-data" },
          });
          if (res.data?.success) {
            setTranscript(res.data.transcript || transcript);
            setAnalysis(res.data.analysis);
            setProcessingSec(res.data.processingTimeSec);
            localStorage.setItem("readingAnalysis", JSON.stringify(res.data.analysis));
            localStorage.setItem("readingTranscript", res.data.transcript || transcript);
            return;
          }
        } catch (whisperErr) {
          console.warn("Whisper endpoint unavailable, falling back to /analyze-reading:", whisperErr.message);
        }
      }

      // Fallback to text-based /analyze-reading
      const res = await AI_API.post("/analyze-reading", {
        text: transcript.trim(),
        expected_text: PASSAGE,
        duration_seconds: durationSeconds,
      });
      setAnalysis(res.data.analysis);
      localStorage.setItem("readingAnalysis", JSON.stringify(res.data.analysis));
      localStorage.setItem("readingTranscript", transcript.trim());
    } catch (error) {
      console.error("Reading analysis failed:", error);
      alert("Reading analysis failed. Please ensure the AI service is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (!analysis) {
      alert("Please complete the reading assessment first.");
      return;
    }
    navigate("/writing");
  };

  return (
    <div className="reading-page">
      <div className="reading-card">
        <h1>Reading Assessment</h1>

        <p className="welcome">
          Welcome, <strong>{student?.name || "Student"}</strong>
        </p>

        <div className="progress">
          <div className="progress-fill"></div>
        </div>
        <p className="step">Step 2 of 4</p>

        <div className="instruction-box">
          <h3>Instructions</h3>
          <ul>
            <li>Read the passage aloud clearly at a natural pace.</li>
            <li>Allow microphone permission when prompted.</li>
            <li>Click Start Recording, read, then click Stop &amp; Analyze.</li>
          </ul>
        </div>

        <div className="paragraph-box">
          <h3>Reading Passage</h3>
          <p>{PASSAGE}</p>
        </div>

        <div className="button-group">
          <button
            className="start-btn"
            onClick={startRecording}
            disabled={recording || loading}
          >
            {recording ? "Recording..." : "Start Recording"}
          </button>

          <button
            className="stop-btn"
            onClick={stopRecording}
            disabled={!recording || loading}
          >
            {loading ? "Analyzing..." : "Stop & Analyze"}
          </button>
        </div>

        {transcript && (
          <div className="transcript-box" style={{ marginTop: "16px" }}>
            <h3>Captured Transcript</h3>
            <p>{transcript}</p>
          </div>
        )}

        {analysis && (
          <div className="analysis-box" style={{ marginTop: "16px" }}>
            <h3>Reading Metrics</h3>
            <p><strong>Accuracy:</strong> {analysis.accuracy}%</p>
            <p><strong>Word Error Rate (WER):</strong> {analysis.werPercent}%</p>
            {analysis.wpm !== null && <p><strong>Speed:</strong> {analysis.wpm} WPM</p>}
            <p><strong>Fluency:</strong> {analysis.fluency}</p>
            {processingSec !== null && (
              <p><strong>Whisper Processing Time:</strong> {processingSec}s</p>
            )}
          </div>
        )}

        <button
          className="next-btn"
          onClick={handleNext}
          style={{ marginTop: "18px" }}
        >
          Next: Writing Assessment
        </button>
      </div>
    </div>
  );
}

export default ReadingAssessment;