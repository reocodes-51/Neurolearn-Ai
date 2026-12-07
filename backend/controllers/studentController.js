const Student = require("../models/Student");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getJwtSecret } = require("../middleware/auth");

const ALLOWED_ROLES = ["student", "teacher", "parent"];

// Register User (Student / Teacher / Parent)
const createStudent = async (req, res) => {
  try {
    const {
      name,
      age,
      gender,
      school,
      className,
      language,
      email,
      password,
      role,
      consentGiven,
      childEmail,
    } = req.body;

    if (
      !name ||
      !age ||
      !gender ||
      !school ||
      !className ||
      !language ||
      !email ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Please fill all required fields.",
      });
    }

    if (String(password).length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters.",
      });
    }

    const assignedRole = ALLOWED_ROLES.includes(role) ? role : "student";

    const existingStudent = await Student.findOne({ email: String(email).toLowerCase().trim() });
    if (existingStudent) {
      return res.status(400).json({
        success: false,
        message: "Email already registered.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const student = await Student.create({
      name,
      role: assignedRole,
      age,
      gender,
      school,
      className,
      language,
      email: String(email).toLowerCase().trim(),
      password: hashedPassword,
      consentGiven: Boolean(consentGiven),
      childEmail: childEmail ? String(childEmail).toLowerCase().trim() : "",
    });

    return res.status(201).json({
      success: true,
      message: "Account registered successfully.",
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        role: student.role,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Login User
const loginStudent = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const student = await Student.findOne({ email: String(email).toLowerCase().trim() });
    if (!student) {
      return res.status(400).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isMatch = await bcrypt.compare(password, student.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const token = jwt.sign(
      {
        id: student._id,
        email: student.email,
        role: student.role || "student",
      },
      getJwtSecret(),
      {
        expiresIn: "7d",
      }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      student: {
        id: student._id,
        name: student.name,
        role: student.role || "student",
        age: student.age,
        gender: student.gender,
        school: student.school,
        className: student.className,
        language: student.language,
        email: student.email,
        consentGiven: student.consentGiven,
        childEmail: student.childEmail,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Current User Profile
const getMe = async (req, res) => {
  try {
    const user = await Student.findById(req.user.id).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }
    return res.status(200).json({ success: true, student: user });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// Get All Students (Teacher only)
const getStudents = async (req, res) => {
  try {
    const students = await Student.find({ role: "student" })
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createStudent,
  loginStudent,
  getMe,
  getStudents,
};