import { useNavigate } from "react-router-dom";
import "../styles/Result.css";

function Result() {
  const navigate = useNavigate();

  const savedAssessment = JSON.parse(localStorage.getItem("lastAssessment") || "null");
  const prediction = JSON.parse(localStorage.getItem("prediction") || "null");
  const reading = JSON.parse(localStorage.getItem("readingAnalysis") || "null");

  const readingScore = savedAssessment?.readingScore ?? reading?.accuracy ?? 0;
  const writingScore = savedAssessment?.writingScore ?? prediction?.analysis?.accuracy ?? 0;
  const werPercent = savedAssessment?.wer ?? reading?.werPercent ?? null;
  const wpm = savedAssessment?.wpm ?? reading?.wpm ?? null;
  const riskLevel = savedAssessment?.riskLevel ?? prediction?.prediction?.riskLevel ?? "Low";
  const confidence = savedAssessment?.confidence ?? prediction?.prediction?.confidence ?? 0;
  const topFactors = savedAssessment?.topFactors ?? prediction?.prediction?.topFactors ?? [];
  const disclaimer =
    prediction?.prediction?.disclaimer ||
    "Screening estimate only — not a medical diagnosis. Consult a qualified specialist for clinical evaluation.";

  const recommendations =
    riskLevel === "High"
      ? [
          "Schedule a formal evaluation with an educational psychologist or speech-language specialist.",
          "Use structured multisensory phonics and guided oral reading (15-20 mins daily).",
          "Provide extra reading time and visual word-spacing aids.",
        ]
      : riskLevel === "Medium"
      ? [
          "Practice guided daily reading aloud with immediate gentle word feedback.",
          "Work on letter-spacing and stroke consistency exercises.",
          "Re-screen in 2-4 weeks to monitor progress.",
        ]
      : [
          "Continue daily reading practice for 15 minutes to build fluency.",
          "Maintain consistent handwriting spacing and posture.",
          "Reassess periodically to track growth.",
        ];

  return (
    <div className="result-page">
      <div className="result-container">
        <div className="result-header">
          <h1>Screening Report</h1>
          <p>AI-assisted reading &amp; handwriting risk-screening summary.</p>
        </div>

        <div
          style={{
            background: "#fff8e1",
            border: "1px solid #f59e0b",
            borderRadius: "8px",
            padding: "12px 16px",
            marginBottom: "20px",
            color: "#78350f",
            fontSize: "0.9rem",
          }}
        >
          <strong>Important Notice:</strong> {disclaimer}
        </div>

        <div className="score-grid">
          <div className="score-card">
            <h4>Reading Accuracy</h4>
            <h2>{readingScore}%</h2>
            <p>
              {werPercent !== null ? `WER: ${werPercent}%` : "Speech Analysis"}
              {wpm !== null ? ` • ${wpm} WPM` : ""}
            </p>
          </div>

          <div className="score-card">
            <h4>Writing Accuracy</h4>
            <h2>{writingScore}%</h2>
            <p>OCR &amp; Stroke Analysis</p>
          </div>

          <div className="score-card">
            <h4>Estimated Risk</h4>
            <h2>{riskLevel}</h2>
            <p>Model Confidence: {confidence}%</p>
          </div>
        </div>

        {topFactors.length > 0 && (
          <div className="report" style={{ marginBottom: "16px" }}>
            <h3>Key Contributing Factors (Explainability)</h3>
            <ul>
              {topFactors.map((factor, idx) => (
                <li key={idx}>• {factor}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="report">
          <h3>Suggested Next Steps</h3>
          <ul>
            {recommendations.map((rec, idx) => (
              <li key={idx}>✔ {rec}</li>
            ))}
          </ul>
        </div>

        <div className="button-group">
          <button className="secondary" onClick={() => window.print()}>
            Export / Print PDF
          </button>

          <button className="secondary" onClick={() => navigate("/reading")}>
            Take Again
          </button>

          <button className="primary" onClick={() => navigate("/dashboard")}>
            Go to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}

export default Result;