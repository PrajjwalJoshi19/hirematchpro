/**
 * analysisService.js
 *
 * Orchestrates the complete resume analysis pipeline.
 *
 * SESSION 7 ADDITIONS:
 *   runTailoring — takes extracted resumeText + jobDescription, calls Gemini tailoring
 *                  Does NOT save to MongoDB (tailoring is ephemeral, shown in modal)
 */

import { extractTextFromPDF } from './pdfService.js';
import { analyzeResume, tailorResume } from './geminiService.js';
import Analysis from '../models/Analysis.js';
import ApiError from '../utils/ApiError.js';

/**
 * Runs the full resume analysis pipeline from PDF buffer to saved MongoDB document.
 *
 * @param {Object} params
 * @param {Buffer}   params.pdfBuffer
 * @param {string}   params.jobDescription
 * @param {string}   params.jobTitle
 * @param {string}   params.versionLabel
 * @param {ObjectId} params.userId
 * @returns {Promise<Analysis>}
 */
export const runAnalysis = async ({ pdfBuffer, jobDescription, jobTitle, versionLabel, userId }) => {
  let resumeText;
  try {
    resumeText = await extractTextFromPDF(pdfBuffer);
    console.log(`[analysisService] Step 1 complete: extracted ${resumeText.length} chars from PDF`);
  } catch (error) {
    console.error('[analysisService] Step 1 FAILED (PDF extraction):', error.message);
    throw error;
  }

  let analysisResult;
  try {
    analysisResult = await analyzeResume(resumeText, jobDescription || '');
    console.log(`[analysisService] Step 2 complete: Gemini returned ATS score ${analysisResult.ats_score}`);
  } catch (error) {
    console.error('[analysisService] Step 2 FAILED (Gemini analysis):', error.message);
    throw error;
  }

  let savedAnalysis;
  try {
    savedAnalysis = await Analysis.create({
      userId,
      jobTitle: jobTitle?.trim() || 'General',
      versionLabel: versionLabel?.trim() || 'v1',
      resumeText,
      jobDescription: jobDescription || '',
      result: analysisResult,
      atsScore: analysisResult.ats_score,
    });
    console.log(`[analysisService] Step 3 complete: saved Analysis ${savedAnalysis._id}`);
  } catch (error) {
    console.error('[analysisService] Step 3 FAILED (MongoDB save):', error.message);
    throw new ApiError(500, 'Your resume was analyzed successfully, but we could not save the result. Please try again.');
  }

  return savedAnalysis;
};

/**
 * Runs JD tailoring on already-extracted resume text.
 * Does NOT save to MongoDB — the result is returned directly to the frontend
 * and displayed in a modal. No persistent storage needed for tailoring.
 *
 * Why accept resumeText instead of pdfBuffer?
 * The ResultsPage already has the extracted text from the Analysis document
 * (stored in analysis.resumeText). Re-uploading the PDF would be unnecessary
 * friction. We pass the stored text directly to Gemini.
 *
 * @param {Object} params
 * @param {string}   params.resumeText     - Already-extracted PDF text from the Analysis document
 * @param {string}   params.jobDescription - The job description to tailor toward
 * @returns {Promise<{ summary_rewrite, experience_rewrites, skills_to_add }>}
 *
 * @throws {ApiError} 429 | 503 from geminiService retry logic
 */
export const runTailoring = async ({ resumeText, jobDescription }) => {
  try {
    const tailoringResult = await tailorResume(resumeText, jobDescription);
    console.log('[analysisService] Tailoring complete');
    return tailoringResult;
  } catch (error) {
    console.error('[analysisService] Tailoring FAILED:', error.message);
    throw error;
  }
};