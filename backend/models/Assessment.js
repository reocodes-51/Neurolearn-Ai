const mongoose = require("mongoose");

const assessmentSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    readingScore: {
      type: Number,
      required: true,
    },
    writingScore: {
      type: Number,
      required: true,
    },
    readingAccuracy: {
      type: Number,
      default: 0,
    },
    writingAccuracy: {
      type: Number,
      default: 0,
    },
    wer: {
      type: Number,
      default: null,
    },
    wpm: {
      type: Number,
      default: null,
    },
    riskLevel: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Low",
    },
    confidence: {
      type: Number,
      default: 0,
    },
    topFactors: {
      type: [String],
      default: [],
    },
    featureImportances: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    transcript: {
      type: String,
      default: "",
    },
    ocrText: {
      type: String,
      default: "",
    },
    processingTimeSec: {
      type: Number,
      default: null,
    },
    aiRecommendation: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Assessment", assessmentSchema);