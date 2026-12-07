const Assessment = require("../models/Assessment");
const Student = require("../models/Student");

// Create Assessment
const createAssessment = async (req, res) => {
  try {
    const {
      studentId,
      readingScore,
      writingScore,
      readingAccuracy,
      writingAccuracy,
      wer,
      wpm,
      riskLevel,
      confidence,
      topFactors,
      featureImportances,
      transcript,
      ocrText,
      processingTimeSec,
      aiRecommendation,
    } = req.body;

    const targetStudentId = studentId || req.user.id;

    if (
      req.user.role === "student" &&
      String(targetStudentId) !== String(req.user.id)
    ) {
      return res.status(403).json({
        success: false,
        message: "Students can only submit assessments for their own account.",
      });
    }

    if (readingScore === undefined || writingScore === undefined) {
      return res.status(400).json({
        success: false,
        message: "readingScore and writingScore are required.",
      });
    }

    const assessment = await Assessment.create({
      studentId: targetStudentId,
      readingScore,
      writingScore,
      readingAccuracy: readingAccuracy ?? readingScore,
      writingAccuracy: writingAccuracy ?? writingScore,
      wer: wer ?? null,
      wpm: wpm ?? null,
      riskLevel: riskLevel || "Low",
      confidence: confidence ?? 0,
      topFactors: Array.isArray(topFactors) ? topFactors : [],
      featureImportances: featureImportances || {},
      transcript: transcript || "",
      ocrText: ocrText || "",
      processingTimeSec: processingTimeSec ?? null,
      aiRecommendation: aiRecommendation || "",
    });

    return res.status(201).json(assessment);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get All Assessments (Teacher only)
const getAssessments = async (req, res) => {
  try {
    const assessments = await Assessment.find()
      .populate("studentId", "-password")
      .sort({ createdAt: -1 });

    return res.status(200).json(assessments);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Assessments of One Student (Self, Parent of child, or Teacher)
const getStudentAssessments = async (req, res) => {
  try {
    const { studentId } = req.params;

    if (req.user.role === "student" && String(req.user.id) !== String(studentId)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Students can only view their own assessments.",
      });
    }

    const assessments = await Assessment.find({ studentId }).sort({
      createdAt: -1,
    });

    return res.status(200).json(assessments);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get Assessments for Parent's linked child by email
const getChildAssessmentsForParent = async (req, res) => {
  try {
    const parent = await Student.findById(req.user.id).select("-password");
    if (!parent || !parent.childEmail) {
      return res.status(200).json({ child: null, assessments: [] });
    }

    const child = await Student.findOne({ email: parent.childEmail }).select("-password");
    if (!child) {
      return res.status(200).json({ child: null, assessments: [] });
    }

    const assessments = await Assessment.find({ studentId: child._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({ child, assessments });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  createAssessment,
  getAssessments,
  getStudentAssessments,
  getChildAssessmentsForParent,
};