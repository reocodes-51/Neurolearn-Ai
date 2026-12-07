import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import "../styles/Register.css";
import API from "../services/api";

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    role: "student",
    age: "",
    gender: "",
    school: "",
    className: "",
    language: "English",
    email: "",
    childEmail: "",
    password: "",
    confirmPassword: "",
    consentGiven: false,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    if (!formData.consentGiven) {
      alert("Please accept the privacy and screening consent notice to continue.");
      return;
    }

    try {
      const response = await API.post("/students", {
        name: formData.name,
        role: formData.role,
        age: Number(formData.age),
        gender: formData.gender,
        school: formData.school,
        className: formData.className,
        language: formData.language,
        email: formData.email,
        childEmail: formData.role === "parent" ? formData.childEmail : "",
        password: formData.password,
        consentGiven: formData.consentGiven,
      });

      alert(response.data.message);
      navigate("/login");
    } catch (error) {
      if (error.response) {
        alert(error.response.data.message);
      } else {
        alert("Registration failed.");
      }
      console.error(error);
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">
        <h1>NeuroLearn AI</h1>
        <h2>Create Account</h2>

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <input
              type="text"
              name="name"
              placeholder="Full Name"
              value={formData.name}
              onChange={handleChange}
              required
            />

            <select name="role" value={formData.role} onChange={handleChange}>
              <option value="student">Role: Student</option>
              <option value="teacher">Role: Teacher / Educator</option>
              <option value="parent">Role: Parent / Guardian</option>
            </select>

            <input
              type="number"
              name="age"
              placeholder="Age"
              value={formData.age}
              onChange={handleChange}
              required
            />

            <select name="gender" value={formData.gender} onChange={handleChange} required>
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>

            <input
              type="text"
              name="school"
              placeholder="School Name"
              value={formData.school}
              onChange={handleChange}
              required
            />

            <input
              type="text"
              name="className"
              placeholder={formData.role === "teacher" ? "Department / Grade" : "Class"}
              value={formData.className}
              onChange={handleChange}
              required
            />

            <input
              type="text"
              name="language"
              placeholder="Preferred Language"
              value={formData.language}
              onChange={handleChange}
              required
            />

            <input
              type="email"
              name="email"
              placeholder="Email"
              value={formData.email}
              onChange={handleChange}
              required
            />

            {formData.role === "parent" && (
              <input
                type="email"
                name="childEmail"
                placeholder="Child's Registered Email (optional)"
                value={formData.childEmail}
                onChange={handleChange}
              />
            )}

            <input
              type="password"
              name="password"
              placeholder="Password (min 6 chars)"
              value={formData.password}
              onChange={handleChange}
              required
            />

            <input
              type="password"
              name="confirmPassword"
              placeholder="Confirm Password"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />
          </div>

          <label style={{ display: "flex", gap: "8px", alignItems: "flex-start", margin: "14px 0", fontSize: "0.85rem", textAlign: "left" }}>
            <input
              type="checkbox"
              name="consentGiven"
              checked={formData.consentGiven}
              onChange={handleChange}
              style={{ width: "auto", marginTop: "3px" }}
            />
            <span>
              I understand NeuroLearn AI is an early <strong>risk-screening aid</strong> (not a medical diagnosis) and consent to processing voice/handwriting samples for educational screening.
            </span>
          </label>

          <button className="register-btn" type="submit">
            Register
          </button>
        </form>

        <p className="register-link">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;