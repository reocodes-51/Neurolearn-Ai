const express = require("express");
const {
  createStudent,
  getStudents,
  getMe,
  loginStudent,
} = require("../controllers/studentController");
const { verifyToken, requireRole } = require("../middleware/auth");

const router = express.Router();

// Register
router.post("/", createStudent);

// Login
router.post("/login", loginStudent);

// Current logged-in user profile
router.get("/me", verifyToken, getMe);

// Get all students (Teacher only)
router.get("/", verifyToken, requireRole("teacher"), getStudents);

module.exports = router;