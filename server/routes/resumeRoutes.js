/**
 * resumeRoutes.js
 *
 * SESSION 7 ADDITIONS:
 *   POST /tailor              — JD tailoring, JSON body (no file upload)
 *   POST /interview-questions — Generate interview questions, JSON body
 *
 * Route ordering:
 *   Static routes (/history, /history/scores, /tailor, /interview-questions)
 *   must come BEFORE dynamic /:id — otherwise Express matches static path
 *   segments as the :id parameter.
 */

import { Router } from 'express';
import auth from '../middleware/auth.js';
import { uploadResume } from '../middleware/upload.js';
import {
  testUpload,
  analyze,
  getHistory,
  getAnalysis,
  deleteAnalysis,
  getScoreHistory,
  tailor,
  generateQuestions,
} from '../controllers/resumeController.js';

const router = Router();

// ─── Routes ───────────────────────────────────────────────────────────────────

// Session 2 test — kept until frontend fully deployed
router.post('/test-upload', auth, uploadResume, testUpload);

// Main analysis — multipart/form-data with file + text fields
router.post('/analyze', auth, uploadResume, analyze);

// JD Tailoring — JSON body, no file upload (uses stored resumeText)
router.post('/tailor', auth, tailor);

// Interview questions — JSON body with missingSkills array
router.post('/interview-questions', auth, generateQuestions);

// History list — no large fields
router.get('/history', auth, getHistory);

// Score history for chart — MUST be before /:id
router.get('/history/scores', auth, getScoreHistory);

// Single analysis — full document with result
router.get('/:id', auth, getAnalysis);

// Delete one analysis
router.delete('/:id', auth, deleteAnalysis);

export default router;