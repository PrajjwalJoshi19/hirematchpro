/**
 * upload.js
 * 
 * Multer configuration for PDF resume uploads.
 * 
 * Configuration decisions:
 *   - MemoryStorage: file lives in RAM as req.file.buffer, never touches disk.
 *     We extract text and discard the buffer. No cleanup needed.
 *   - fileFilter: rejects anything that is not a PDF at the MIME type level
 *     before Multer even reads the file bytes.
 *   - limits.fileSize: 5MB ceiling. Most resumes are under 500KB.
 *     This prevents accidental (or malicious) huge file uploads from blocking RAM.
 * 
 * Exports:
 *   uploadResume — middleware for a single file in the 'resume' field
 */

import multer from 'multer';
import ApiError from '../utils/ApiError.js';

// ─── Storage Engine ──────────────────────────────────────────────────────────

// memoryStorage() stores the uploaded file as a Buffer in req.file.buffer.
// No destination path needed — the file never exists on the filesystem.
const storage = multer.memoryStorage();

// ─── File Filter ─────────────────────────────────────────────────────────────

/**
 * Validates that the uploaded file is a PDF.
 * 
 * Multer calls this function for every uploaded file before writing it anywhere.
 * 
 * @param {Request}  req  - Express request object
 * @param {Object}   file - File descriptor from Multer: { fieldname, originalname, mimetype, ... }
 * @param {Function} cb   - Callback: cb(error, acceptFile)
 *                          cb(null, true)  → accept the file
 *                          cb(error, false) → reject with error
 */
const fileFilter = (req, file, cb) => {
  // file.mimetype is set by the client's browser based on the file extension.
  // 'application/pdf' is the official MIME type for PDF files.
  // Note: MIME type can be spoofed — a malicious user could rename a .exe to .pdf
  // and set the mimetype manually. For production-grade security, you would also
  // inspect the first 4 bytes of the buffer (the "magic bytes" %PDF) after upload.
  // For our portfolio project, MIME type check is sufficient.
  if (file.mimetype === 'application/pdf') {
    // null as first argument means no error. true means accept this file.
    cb(null, true);
  } else {
    // Passing an ApiError as the first argument rejects the file and
    // routes the error to Express's error handler middleware.
    cb(new ApiError(400, 'Only PDF files are accepted. Please upload a .pdf file.'), false);
  }
};

// ─── Multer Instance ─────────────────────────────────────────────────────────

const upload = multer({
  storage,    // use memoryStorage defined above
  fileFilter, // use our PDF validation function
  limits: {
    // 5 * 1024 * 1024 = 5,242,880 bytes = 5MB
    // If the uploaded file exceeds this, Multer throws a MulterError
    // with code 'LIMIT_FILE_SIZE', which our errorHandler catches.
    fileSize: 5 * 1024 * 1024,
  },
});

// ─── Exports ──────────────────────────────────────────────────────────────────

/**
 * uploadResume
 * 
 * Express middleware that processes a single file upload from the 'resume' form field.
 * After this middleware runs:
 *   - req.file exists if a PDF was uploaded (contains .buffer, .originalname, .size, .mimetype)
 *   - req.file is undefined if no file was sent
 * 
 * The string 'resume' must match the field name used in the frontend FormData.
 * append('resume', file) → upload.single('resume') ✓
 * append('pdf', file)    → upload.single('resume') ✗ — req.file would be undefined
 */
export const uploadResume = upload.single('resume');