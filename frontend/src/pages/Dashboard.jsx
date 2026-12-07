import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import API, { AI_API } from "../services/api";
import "../styles/Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("student") || "null");

  const [assessments, setAssessments] = useState([]);
  const [students, setStudents] = useState([]);
  const [childInfo, setChildInfo] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  const role = user.role || "student";

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        if (role === "teacher") {
          const [studentsRes, assessmentsRes, modelRes] = await Promise.allSettled([
            API.get("/students"),
            API.get("/assessments"),
            AI_API.get("/model-info"),
          ]);
          if (studentsRes.status === "fulfilled") {
            setStudents(studentsRes.value.data.students || []);
          }
          if (assessmentsRes.status === "fulfilled") {
            setAssessments(assessmentsRes.value.data || []);
          }
          if (modelRes.status === "fulfilled") {
            setModelInfo(modelRes.value.data.metrics || null);
          }
        } else if (role === "parent") {
          const res = await API.get("/assessments/parent/child");
          setChildInfo(res.data.child || null);
          setAssessments(res.data.assessments || []);
        } else {
          const res = await API.get(`/assessments/${user.id}`);
          setAssessments(res.data || []);
        }
      } catch (err) {
        console.error("Dashboard load error:", err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [role, user.id]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("student");
    navigate("/login");
  };

  const chartData = [...assessments]
    .reverse()
    .map((a, idx) => ({
      name: `#${idx + 1}`,
      Reading: a.readingScore,
      Writing: a.writingScore,
    }));

  const featureData = modelInfo?.feature_importances_pct
    ? Object.entries(modelInfo.feature_importances_pct).map(([feature, importance]) => ({
        feature,
        importance,
      }))
    : [];

  const latest = assessments[0] || null;

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>NeuroLearn AI — {role.charAt(0).toUpperCase() + role.slice(1)} Dashboard</h1>
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </header>

      <div
        style={{
          background: "#fff8e1",
          border: "1px solid #f59e0b",
          borderRadius: "8px",
          padding: "10px 16px",
          marginBottom: "18px",
          color: "#78350f",
          fontSize: "0.88rem",
        }}
      >
        <strong>Screening Disclaimer:</strong> NeuroLearn AI estimates dyslexia risk as an educational screening aid only — it is not a medical diagnosis.
      </div>

      <section className="welcome-card">
        <h2>Welcome, {user.name}</h2>
        <p>
          Role: <strong>{role.toUpperCase()}</strong> • School: {user.school}
        </p>
      </section>

      {role === "student" && (
        <>
          <section className="assessment-section">
            <div className="assessment-card" onClick={() => navigate("/reading")}>
              <h2>Reading Assessment</h2>
              <p>Record reading aloud for Whisper WER &amp; fluency analysis.</p>
              <button>Start Reading Test</button>
            </div>

            <div className="assessment-card" onClick={() => navigate("/writing")}>
              <h2>Writing Assessment</h2>
              <p>Upload handwriting samples for OCR &amp; ML risk screening.</p>
              <button>Start Writing Test</button>
            </div>
          </section>

          <section className="progress-card">
            <h2>Latest Screening Summary</h2>
            {loading ? (
              <p>Loading assessments...</p>
            ) : latest ? (
              <div>
                <p>Reading Score: <strong>{latest.readingScore}%</strong> {latest.wer !== null ? `(WER: ${latest.wer}%)` : ""}</p>
                <p>Writing Score: <strong>{latest.writingScore}%</strong></p>
                <p>Estimated Risk: <strong>{latest.riskLevel}</strong> ({latest.confidence}% confidence)</p>
              </div>
            ) : (
              <p>No assessments recorded yet. Start with the Reading Assessment above.</p>
            )}
          </section>
        </>
      )}

      {role === "teacher" && (
        <>
          <section className="profile-card">
            <h2>Class Screening Overview</h2>
            <p>Total Registered Students: <strong>{students.length}</strong> • Total Screenings: <strong>{assessments.length}</strong></p>
            {assessments.length > 0 && (
              <div style={{ overflowX: "auto", marginTop: "12px" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #e2e8f0" }}>
                      <th style={{ padding: "8px" }}>Student</th>
                      <th style={{ padding: "8px" }}>Reading</th>
                      <th style={{ padding: "8px" }}>Writing</th>
                      <th style={{ padding: "8px" }}>Risk Level</th>
                      <th style={{ padding: "8px" }}>Confidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assessments.slice(0, 15).map((a) => (
                      <tr key={a._id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                        <td style={{ padding: "8px" }}>{a.studentId?.name || "Student"}</td>
                        <td style={{ padding: "8px" }}>{a.readingScore}%</td>
                        <td style={{ padding: "8px" }}>{a.writingScore}%</td>
                        <td style={{ padding: "8px" }}><strong>{a.riskLevel}</strong></td>
                        <td style={{ padding: "8px" }}>{a.confidence}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {featureData.length > 0 && (
            <section className="profile-card">
              <h2>ML Model Explainability (Feature Importance %)</h2>
              <p style={{ fontSize: "0.9rem", marginBottom: "10px" }}>
                Selected Model: <strong>{modelInfo.selected_model}</strong> • Dataset: {modelInfo.dataset?.total_samples} samples
              </p>
              <div style={{ width: "100%", height: 260 }}>
                <ResponsiveContainer>
                  <BarChart data={featureData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="feature" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="importance" fill="#4f46e5" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}
        </>
      )}

      {role === "parent" && (
        <section className="profile-card">
          <h2>Child Progress Report</h2>
          {childInfo ? (
            <p>
              Linked Child: <strong>{childInfo.name}</strong> ({childInfo.className}, {childInfo.school})
            </p>
          ) : (
            <p>No linked child found for email <strong>{user.childEmail || "none"}</strong>. Register with your child&apos;s email to link accounts.</p>
          )}
          <button className="logout-btn" style={{ marginTop: "10px" }} onClick={() => window.print()}>
            Export / Print PDF Report
          </button>
        </section>
      )}

      {chartData.length > 0 && (
        <section className="profile-card">
          <h2>Progress Over Time</h2>
          <div style={{ width: "100%", height: 250 }}>
            <ResponsiveContainer>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="Reading" stroke="#2563eb" strokeWidth={2} />
                <Line type="monotone" dataKey="Writing" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
    </div>
  );
}

export default Dashboard;