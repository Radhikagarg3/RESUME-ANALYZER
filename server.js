import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import fs from "fs";
import path from "path";
import { createRequire } from "module";

dotenv.config();

// Fix for pdf-parse in ES modules
const require = createRequire(import.meta.url);
const pdfParse = require("pdf-parse");

const app = express();
const PORT = 5000;

// Middlewares
app.use(cors());
app.use(express.json());

// Serve index.html
app.use(express.static(process.cwd()));

// Multer setup
const upload = multer({
  dest: "uploads/",
});

// ROOT ROUTE → open index.html
app.get("/", (req, res) => {
  res.sendFile(path.join(process.cwd(), "index.html"));
});


// ============================
// UPLOAD ROUTE
// ============================

app.post(
  "/upload",
  upload.fields([
    { name: "resume", maxCount: 1 },
    { name: "job", maxCount: 1 },
  ]),
  async (req, res) => {
    try {

      console.log("Files received:", req.files);

      // Paths
      const resumePath = req.files.resume[0].path;
      const jobPath = req.files.job[0].path;

      // Read files
      const resumeBuffer = fs.readFileSync(resumePath);
      const jobBuffer = fs.readFileSync(jobPath);

      // Extract text
      const resumeData = await pdfParse(resumeBuffer);
      const jobData = await pdfParse(jobBuffer);

      const resumeText = resumeData.text.toLowerCase();
      const jobText = jobData.text.toLowerCase();

      // ======================
      // SIMPLE MATCH SCORE
      // ======================

      const jobWords = jobText.split(/\W+/).filter(w => w.length > 2);

      let matchCount = 0;

      jobWords.forEach(word => {
        if (resumeText.includes(word)) {
          matchCount++;
        }
      });

      const score = Math.min(
        100,
        Math.round((matchCount / jobWords.length) * 100)
      );

      // Response
      res.json({
        message: "Analysis Complete ✅",
        score: score,
        strengths: "Basic keyword matches found",
        gaps: "Detailed AI analysis coming next step",
      });

    } catch (error) {
      console.error("ERROR:", error);
      res.status(500).json({
        message: "Error processing files",
      });
    }
  }
);


// ============================
// START SERVER
// ============================

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});