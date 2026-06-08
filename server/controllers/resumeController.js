/**
 * resumeController.js
 *
 * HTTP handlers for all resume-related endpoints.
 *
 * SESSION 7 ADDITIONS:
 *   tailor            — runs JD tailoring on stored resume text
 *   generateQuestions — generates interview questions for missing skills
 */

import { extractTextFromPDF } from '../services/pdfService.js';
import { runAnalysis, runTailoring } from '../services/analysisService.js';
import { generateInterviewQuestions as genInterviewQuestions } from '../services/geminiService.js';
import Analysis from '../models/Analysis.js';
import ApiError from '../utils/ApiError.js';

// ─── testUpload (Session 2) ───────────────────────────────────────────────────

export const testUpload = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, 'No file uploaded. Please attach a PDF file in the resume field.');
    }
    const extractedText = await extractTextFromPDF(req.file.buffer);
    return res.status(200).json({
      success: true,
      data: {
        message: 'PDF uploaded and text extracted successfully',
        file_info: {
          original_name: req.file.originalname,
          size_kb: (req.file.size / 1024).toFixed(2),
          mime_type: req.file.mimetype,
        },
        extraction_stats: {
          total_characters: extractedText.length,
          estimated_words: extractedText.split(/\s+/).filter(Boolean).length,
        },
        text_preview: extractedText.substring(0, 500),
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── analyze (Session 4) ──────────────────────────────────────────────────────

export const analyze = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, 'No PDF resume uploaded. Please attach your resume in the "resume" form field.');
    }
    const { jobDescription = '', jobTitle = 'General', versionLabel = 'v1' } = req.body;
    console.log(`\n[analyze] User: ${req.user.email} | Job: "${jobTitle}" | Version: "${versionLabel}"`);
    const savedAnalysis = await runAnalysis({
      pdfBuffer: req.file.buffer,
      jobDescription,
      jobTitle,
      versionLabel,
      userId: req.user._id,
    });
    return res.status(201).json({ success: true, data: { analysis: savedAnalysis } });
  } catch (error) {
    next(error);
  }
};

// ─── getHistory (Session 4) ───────────────────────────────────────────────────

export const getHistory = async (req, res, next) => {
  try {
    const analyses = await Analysis.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .select('-resumeText -jobDescription -result');
    return res.status(200).json({ success: true, data: { count: analyses.length, analyses } });
  } catch (error) {
    next(error);
  }
};

// ─── getAnalysis (Session 4) ──────────────────────────────────────────────────

export const getAnalysis = async (req, res, next) => {
  try {
    const analysis = await Analysis.findById(req.params.id);
    if (!analysis) throw new ApiError(404, 'Analysis not found. It may have been deleted.');
    if (analysis.userId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You do not have permission to view this analysis.');
    }
    return res.status(200).json({ success: true, data: { analysis } });
  } catch (error) {
    next(error);
  }
};

// ─── deleteAnalysis (Session 4) ───────────────────────────────────────────────

export const deleteAnalysis = async (req, res, next) => {
  try {
    const analysis = await Analysis.findById(req.params.id);
    if (!analysis) throw new ApiError(404, 'Analysis not found. It may have already been deleted.');
    if (analysis.userId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You do not have permission to delete this analysis.');
    }
    await analysis.deleteOne();
    return res.status(200).json({ success: true, data: { message: 'Analysis deleted successfully.', deleted_id: req.params.id } });
  } catch (error) {
    next(error);
  }
};

// ─── getScoreHistory (Session 4) ──────────────────────────────────────────────

export const getScoreHistory = async (req, res, next) => {
  try {
    const { jobTitle } = req.query;
    if (!jobTitle || jobTitle.trim().length === 0) {
      throw new ApiError(400, 'The jobTitle query parameter is required.');
    }
    const scoreHistory = await Analysis.find({ userId: req.user._id, jobTitle: jobTitle.trim() })
      .sort({ createdAt: 1 })
      .select('versionLabel atsScore createdAt');
    return res.status(200).json({ success: true, data: { jobTitle: jobTitle.trim(), count: scoreHistory.length, scoreHistory } });
  } catch (error) {
    next(error);
  }
};

// ─── tailor (Session 7) ───────────────────────────────────────────────────────

/**
 * POST /api/v1/resume/tailor
 *
 * Runs JD tailoring using already-extracted resume text.
 * Accepts JSON body (not multipart) because the frontend passes
 * the stored resumeText from the Analysis document — no re-upload needed.
 *
 * Request body: { resumeText: string, jobDescription: string }
 * Response 200: { tailoring: { summary_rewrite, experience_rewrites, skills_to_add } }
 *
 * @param {Request}  req - req.body.resumeText, req.body.jobDescription
 * @param {Response} res
 * @param {Function} next
 */
export const tailor = async (req, res, next) => {
  try {
    const { resumeText, jobDescription } = req.body;

    if (!resumeText || resumeText.trim().length < 50) {
      throw new ApiError(400, 'Resume text is required for tailoring. Please ensure your resume was analyzed first.');
    }
    if (!jobDescription || jobDescription.trim().length < 30) {
      throw new ApiError(400, 'A detailed job description is required for tailoring.');
    }

    console.log(`\n[tailor] User: ${req.user.email} | Resume: ${resumeText.length} chars | JD: ${jobDescription.length} chars`);

    // runTailoring calls geminiService.tailorResume — which has retry logic and validation
    const tailoringResult = await runTailoring({
      resumeText: resumeText.trim(),
      jobDescription: jobDescription.trim(),
    });

    return res.status(200).json({
      success: true,
      data: { tailoring: tailoringResult },
    });

  } catch (error) {
    next(error);
  }
};

// ─── generateQuestions (Session 7) ───────────────────────────────────────────

/**
 * POST /api/v1/resume/interview-questions
 *
 * Generates targeted interview questions for missing skills.
 * Only processes high and medium importance skills — low importance
 * skills are not prioritized for interview prep.
 *
 * Request body: { missingSkills: Array<{ skill, importance }> }
 * Response 200: { questions: Array<{ skill, question, talking_point }> }
 *
 * @param {Request}  req - req.body.missingSkills
 * @param {Response} res
 * @param {Function} next
 */
export const generateQuestions = async (req, res, next) => {
  try {
    const { missingSkills } = req.body;

    if (!Array.isArray(missingSkills) || missingSkills.length === 0) {
      throw new ApiError(400, 'missingSkills must be a non-empty array.');
    }

    // Only generate for high and medium importance — low importance skills
    // are nice-to-haves and not worth interview prep focus
    const relevantSkills = missingSkills.filter(
      (s) => s.importance === 'high' || s.importance === 'medium'
    );

    if (relevantSkills.length === 0) {
      // All missing skills are low importance — return empty, not an error
      return res.status(200).json({
        success: true,
        data: { questions: [] },
      });
    }

    console.log(`\n[generateQuestions] User: ${req.user.email} | Skills: ${relevantSkills.map(s => s.skill).join(', ')}`);

    // genInterviewQuestions is imported from geminiService with an alias
    // to avoid naming conflict with this controller function
    const result = await genInterviewQuestions(relevantSkills);

    return res.status(200).json({
      success: true,
      data: { questions: result.questions },
    });

  } catch (error) {
    next(error);
  }
};