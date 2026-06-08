/**
 * pdfService.js
 * 
 * Service layer for PDF processing.
 * 
 * Responsibility: take a raw PDF buffer, extract text, clean it,
 * validate it is usable, and return a clean string.
 * 
 * Why a service layer and not just code in the controller?
 * The controller's job is HTTP: read req, call service, send res.
 * The service's job is business logic: the actual work.
 * Separation means we can test pdfService independently of Express,
 * and reuse it in other contexts (a CLI tool, a batch processor, etc.)
 */

import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import ApiError from '../utils/ApiError.js';
/**
 * Extracts and cleans text content from a PDF buffer.
 * 
 * @param {Buffer} buffer - Raw PDF file bytes from Multer's memory storage (req.file.buffer)
 * @returns {Promise<string>} - Cleaned, normalized text content of the PDF
 * @throws {ApiError} 400 - If the PDF contains no extractable text (scanned/image PDF)
 * @throws {ApiError} 400 - If the PDF is password-protected or corrupted
 */
export const extractTextFromPDF = async (buffer) => {
  let data;

  try {
    // pdf-parse reads the binary buffer and returns a data object.
    // This is async because parsing can take time for large multi-page PDFs.
    // data.text contains all extracted text concatenated across all pages.
    // data.numpages contains the page count.
    // data.info contains metadata like Author, Creator, Title.
    data = await pdfParse(buffer);
  } catch (parseError) {
    // pdf-parse throws when the file is corrupted, password-protected,
    // or not a valid PDF at all (e.g., a file renamed to .pdf).
    console.error('[pdfService] pdf-parse failed:', parseError.message);
    throw new ApiError(
      400,
      'Could not read the PDF file. It may be corrupted, password-protected, or not a valid PDF.'
    );
  }

  // ── Text Cleaning Pipeline ──────────────────────────────────────────────────

  let text = data.text;

  // Step 1: Collapse three or more consecutive newlines into exactly two.
  // pdf-parse often produces excessive blank lines between sections.
  // Two newlines represent a paragraph break — more than that is noise.
  // \n{3,} means "match 3 or more consecutive newline characters"
  text = text.replace(/\n{3,}/g, '\n\n');

  // Step 2: Replace runs of 3 or more spaces (or tabs) with a single space.
  // Multi-column PDFs sometimes produce "Python     JavaScript     React"
  // which we normalize to "Python JavaScript React".
  // [ \t] matches space or tab. {3,} means 3 or more of them.
  text = text.replace(/[ \t]{3,}/g, ' ');

  // Step 3: Trim leading and trailing whitespace from the entire string.
  text = text.trim();

  // ── Scanned PDF Detection ───────────────────────────────────────────────────

  // A scanned PDF (image-only, no text layer) produces empty or near-empty text.
  // 50 characters is our minimum threshold: even a minimal resume with just a name,
  // email, and one job title would exceed 50 characters.
  if (text.length < 50) {
    throw new ApiError(
      400,
      'Please upload a text-based PDF. Scanned or image-only PDFs cannot be processed. ' +
      'Try exporting your resume as PDF from a word processor (Google Docs, Microsoft Word).'
    );
  }

  // Log extraction stats to the server console for debugging.
  // numpages tells us how many pages were parsed.
  // We log only in development — production logs should be minimal.
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[pdfService] Extracted ${text.length} characters from ${data.numpages} page(s)`);
  }

  return text;
};