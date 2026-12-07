const express = require("express");
const router = express.Router();
const {
  createAssessment,
  getAssessments,
  getStudentAssessments,
  getChildAssessmentsForParent,
} = require("../controllers/assessmentController");
const { verifyToken, requireRole } = require("../middleware/auth");

// Create Assessment (Authenticated users)
router.post("/", verifyToken, createAssessment);

// Get All Assessments (Teacher only)
router.get("/", verifyToken, requireRole("teacher"), getAssessments);

// Get Parent's Linked Child Assessments (Parent only)
router.get("/parent/child", verifyToken, requireRole("parent"), getChildAssessmentsForParent);

// Get One Student's Assessments (Self, Teacher, or Parent)
router.get("/:studentId", verifyToken, getStudentAssessments);

module.exports = router;