/**
 * geminiService.js
 *
 * Service layer for all Gemini API interactions.
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import ApiError from '../utils/ApiError.js';
import {
  buildAnalysisPrompt,
  buildTailoringPrompt,
  buildInterviewPrompt,
} from '../prompts/resumePrompt.js';

// ─── Gemini Client Factory ─────────────────────────────────────────────────────

/**
 * Creates and returns a configured Gemini model instance.
 * Called at request time so process.env is guaranteed to be loaded.
 *
 * @returns {GenerativeModel}
 */
const getGeminiModel = () => {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

  return genAI.getGenerativeModel({
    model: 'gemini-3.5-flash',
    generationConfig: {
      // temperature 0 = deterministic output, same input → same output every time.
      // This is correct for a JSON API — we want consistency not creativity.
      temperature: 0,

      // responseMimeType: 'application/json' is intentionally NOT set here.
      // On Gemini's free tier, JSON mode silently caps output at ~4000 characters
      // regardless of maxOutputTokens. Removing it gives the full token budget.
      // We enforce JSON output through prompt engineering instead (equally reliable).

      maxOutputTokens: 8192,
    },
  });
};

// ─── Utility: Strip Markdown Fences ──────────────────────────────────────────

/**
 * Removes markdown code fences Gemini occasionally wraps JSON in.
 *
 * @param {string} rawText
 * @returns {string}
 */
const stripMarkdownFences = (rawText) => {
  return rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
};

// ─── Utility: Repair Truncated JSON ───────────────────────────────────────────

/**
 * Attempts to repair JSON that was truncated mid-generation.
 * Counts unclosed braces and brackets, removes trailing incomplete tokens,
 * then closes all open structures in reverse order.
 *
 * Example of what this repairs:
 *   { "suggestions": ["fix this", "also fix   →  { "suggestions": ["fix this"] }
 *
 * @param {string} text - Raw potentially truncated JSON string
 * @returns {string}    - Repaired JSON string (may still fail JSON.parse if too corrupted)
 */
const repairTruncatedJSON = (text) => {
  const stack = [];   // tracks open { and [ characters in order
  let inString = false;
  let escaped = false;

  // Walk every character to track open/close state
  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (escaped) { escaped = false; continue; }
    // A backslash inside a string means the next character is escaped
    if (char === '\\' && inString) { escaped = true; continue; }
    // Toggle string mode on unescaped quotes
    if (char === '"') { inString = !inString; continue; }
    // Ignore everything inside string values
    if (inString) continue;

    if (char === '{' || char === '[') stack.push(char);
    else if (char === '}' || char === ']') stack.pop();
  }

  // If stack is empty, JSON is already balanced — no repair needed
  if (stack.length === 0) return text;

  let repaired = text.trimEnd();

  // Remove trailing comma before closing (e.g., ["a", "b",  →  ["a", "b")
  if (repaired.endsWith(',')) repaired = repaired.slice(0, -1);

  // If truncation happened inside a string, close the string first
  if (inString) repaired += '"';

  // Close all open structures in reverse order (LIFO)
  while (stack.length > 0) {
    const open = stack.pop();
    repaired += open === '{' ? '}' : ']';
  }

  return repaired;
};

// ─── Utility: Validate Analysis Result ────────────────────────────────────────

/**
 * Validates that a parsed Gemini response matches our required analysis schema.
 *
 * @param {Object} parsed
 * @throws {Error} if any required field is missing or has the wrong type
 */
const validateAnalysisResult = (parsed) => {
  const errors = [];

  if (typeof parsed.ats_score !== 'number') errors.push('ats_score is missing or not a number');
  else if (parsed.ats_score < 0 || parsed.ats_score > 100) errors.push(`ats_score ${parsed.ats_score} is outside 0-100`);

  if (typeof parsed.ats_reasoning !== 'string' || parsed.ats_reasoning.trim().length === 0)
    errors.push('ats_reasoning is missing or empty');

  if (!Array.isArray(parsed.matched_skills)) errors.push('matched_skills is not an array');

  if (!Array.isArray(parsed.missing_skills)) {
    errors.push('missing_skills is not an array');
  } else {
    const validImportance = ['high', 'medium', 'low'];
    parsed.missing_skills.forEach((item, i) => {
      if (typeof item.skill !== 'string') errors.push(`missing_skills[${i}].skill missing`);
      if (!validImportance.includes(item.importance))
        errors.push(`missing_skills[${i}].importance "${item.importance}" must be high/medium/low`);
    });
  }

  const requiredSections = ['summary', 'experience', 'skills', 'education', 'projects'];
  if (!parsed.section_feedback || typeof parsed.section_feedback !== 'object') {
    errors.push('section_feedback is missing');
  } else {
    requiredSections.forEach((section) => {
      const s = parsed.section_feedback[section];
      if (!s) errors.push(`section_feedback.${section} is missing`);
      else {
        if (typeof s.score !== 'number') errors.push(`section_feedback.${section}.score not a number`);
        if (typeof s.feedback !== 'string' || s.feedback.trim().length === 0)
          errors.push(`section_feedback.${section}.feedback missing`);
      }
    });
  }

  if (!Array.isArray(parsed.top_job_matches) || parsed.top_job_matches.length < 1)
    errors.push('top_job_matches must be array with at least 1 item');
  else {
    parsed.top_job_matches.forEach((m, i) => {
      if (typeof m.role !== 'string') errors.push(`top_job_matches[${i}].role not a string`);
      if (typeof m.match_percentage !== 'number') errors.push(`top_job_matches[${i}].match_percentage not a number`);
    });
  }

  if (!parsed.keyword_analysis || typeof parsed.keyword_analysis !== 'object')
    errors.push('keyword_analysis missing');
  else {
    if (!Array.isArray(parsed.keyword_analysis.found)) errors.push('keyword_analysis.found not an array');
    if (!Array.isArray(parsed.keyword_analysis.missing)) errors.push('keyword_analysis.missing not an array');
  }

  if (!Array.isArray(parsed.improvement_suggestions)) errors.push('improvement_suggestions not an array');

  if (errors.length > 0) {
    throw new Error(`Schema validation failed (${errors.length} errors): ${errors.join(' | ')}`);
  }
};

// ─── Private: Execute One Gemini Call ─────────────────────────────────────────

/**
 * Sends one prompt to Gemini, strips markdown, repairs if truncated,
 * parses JSON, and validates schema.
 *
 * @param {GenerativeModel} model
 * @param {string} prompt
 * @param {Function} validateFn
 * @returns {Promise<Object>}
 */
const executeGeminiCall = async (model, prompt, validateFn) => {
  const result = await model.generateContent(prompt);
  const rawText = result.response.text();
  const cleanedText = stripMarkdownFences(rawText);

  // Attempt 1: parse as-is
  try {
    const parsed = JSON.parse(cleanedText);
    validateFn(parsed);
    return parsed;
  } catch (firstParseError) {
    // Log the raw text so we can debug what Gemini actually returned
    console.error('\n=== 🚨 RAW RESPONSE THAT FAILED TO PARSE ===');
    console.error(cleanedText);
    console.error('============================================\n');

    // Attempt 2: try to repair truncated JSON before giving up
    console.warn('[geminiService] Initial parse failed, attempting JSON repair...');
    const repairedText = repairTruncatedJSON(cleanedText);

    // If repair produced the same string, there's nothing more we can do
    if (repairedText === cleanedText) throw firstParseError;

    // Try parsing the repaired version
    const parsed = JSON.parse(repairedText); // throws SyntaxError if still broken
    validateFn(parsed);                       // throws Error if schema is wrong

    console.log('[geminiService] JSON repair succeeded');
    return parsed;
  }
};

// ─── Private: Check for Rate Limit ────────────────────────────────────────────

const isRateLimitError = (error) =>
  error.status === 429 || error.message?.includes('429') || error.message?.includes('quota');

// ─── Private: Two-Attempt Wrapper ─────────────────────────────────────────────

/**
 * Calls executeGeminiCall with one retry on failure.
 * Rate limit errors skip retry and surface immediately.
 *
 * @param {GenerativeModel} model
 * @param {string} prompt
 * @param {Function} validateFn
 * @param {string} operationName - for logging
 * @returns {Promise<Object>}
 */
const callWithRetry = async (model, prompt, validateFn, operationName) => {
  try {
    const result = await executeGeminiCall(model, prompt, validateFn);
    console.log(`[geminiService] ${operationName}: attempt 1 succeeded`);
    return result;
  } catch (firstError) {
    if (isRateLimitError(firstError)) {
      console.error(`[geminiService] ${operationName}: rate limit on attempt 1`);
      throw new ApiError(429, 'AI service rate limit reached. Please wait one minute and try again.');
    }
    console.warn(`[geminiService] ${operationName}: attempt 1 failed, retrying. Reason: ${firstError.message}`);
    await new Promise(resolve => setTimeout(resolve, 3000));
  }

  try {
    const result = await executeGeminiCall(model, prompt, validateFn);
    console.log(`[geminiService] ${operationName}: attempt 2 succeeded`);
    return result;
  } catch (secondError) {
    if (isRateLimitError(secondError)) {
      console.error(`[geminiService] ${operationName}: rate limit on attempt 2`);
      throw new ApiError(429, 'AI service rate limit reached. Please wait one minute and try again.');
    }
    console.error(`[geminiService] ${operationName}: both attempts failed. Error: ${secondError.message}`);
    throw new ApiError(503, 'AI analysis service returned an unexpected response. Please try again.');
  }
};

// ─── Public Functions ─────────────────────────────────────────────────────────

/**
 * Sends resume text and job description to Gemini for full ATS analysis.
 *
 * @param {string} resumeText
 * @param {string} jobDescription
 * @returns {Promise<Object>}
 */
export const analyzeResume = async (resumeText, jobDescription) => {
  const model = getGeminiModel();
  const prompt = buildAnalysisPrompt(resumeText, jobDescription);
  return callWithRetry(model, prompt, validateAnalysisResult, 'analyzeResume');
};

/**
 * Rewrites resume summary and experience bullets to match JD keywords.
 *
 * @param {string} resumeText
 * @param {string} jobDescription
 * @returns {Promise<Object>}
 */
export const tailorResume = async (resumeText, jobDescription) => {
  const model = getGeminiModel();
  const prompt = buildTailoringPrompt(resumeText, jobDescription);

  const validateTailoringResult = (parsed) => {
    if (typeof parsed.summary_rewrite !== 'string' || parsed.summary_rewrite.trim().length < 10)
      throw new Error('summary_rewrite is missing or too short');
    if (!Array.isArray(parsed.experience_rewrites))
      throw new Error('experience_rewrites must be an array');
    if (!Array.isArray(parsed.skills_to_add))
      throw new Error('skills_to_add must be an array');
  };

  return callWithRetry(model, prompt, validateTailoringResult, 'tailorResume');
};

/**
 * Generates targeted interview questions for missing skills.
 *
 * @param {Array<{skill: string, importance: string}>} missingSkills
 * @returns {Promise<Object>}
 */
export const generateInterviewQuestions = async (missingSkills) => {
  const model = getGeminiModel();
  const prompt = buildInterviewPrompt(missingSkills);

  const validateQuestionsResult = (parsed) => {
    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0)
      throw new Error('questions must be a non-empty array');
    parsed.questions.forEach((q, i) => {
      if (typeof q.skill !== 'string') throw new Error(`questions[${i}].skill missing`);
      if (typeof q.question !== 'string') throw new Error(`questions[${i}].question missing`);
      if (typeof q.talking_point !== 'string') throw new Error(`questions[${i}].talking_point missing`);
    });
  };

  return callWithRetry(model, prompt, validateQuestionsResult, 'generateInterviewQuestions');
};