/**
 * Analysis.js
 *
 * Mongoose model for storing resume analysis results.
 *
 * One Analysis document = one complete Gemini analysis run.
 * Users can have many analyses (multiple resumes, multiple job titles, multiple versions).
 *
 * Key design decisions:
 *   - result: Mixed stores the complete Gemini JSON as-is, no sub-schema needed
 *   - atsScore is extracted from result and stored separately for fast sorting/filtering
 *     without having to parse the full Mixed result field in queries
 *   - Compound index on (userId, jobTitle, createdAt) makes the score history
 *     chart query fast even with thousands of analyses in the collection
 *   - resumeText is stored to allow re-running analysis without re-uploading PDF
 */

import mongoose from 'mongoose';

const AnalysisSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      // ref: 'User' enables Mongoose's populate() feature —
      // you can replace userId with the full User document in one query
      ref: 'User',
      required: [true, 'userId is required — analysis must belong to a user'],
      // Single-field index for: Analysis.find({ userId: '...' })
      // The compound index below also covers this, but an explicit index
      // here makes queries without jobTitle filter faster.
      index: true,
    },

    jobTitle: {
      type: String,
      // Groups analyses by the role being targeted.
      // "Software Engineer at Microsoft" analyses form one group.
      // "Backend Developer at Amazon" form another.
      // This is the grouping key for the score history chart.
      default: 'General',
      trim: true,
      maxlength: [200, 'Job title cannot exceed 200 characters'],
    },

    versionLabel: {
      type: String,
      // User-defined label like "v1", "v2", "After LinkedIn review", "Final"
      // Appears on the X-axis of the score history Recharts line chart
      default: 'v1',
      trim: true,
      maxlength: [50, 'Version label cannot exceed 50 characters'],
    },

    resumeText: {
      type: String,
      // Stores the cleaned text extracted by pdf-parse.
      // Allows us to re-run analysis on the same resume text without re-uploading.
      // Typical size: 1000-5000 characters for a 1-2 page resume.
    },

    jobDescription: {
      type: String,
      default: '',
      // Stores the job description used for this analysis.
      // Enables comparison: same resume against different JDs.
    },

    result: {
      // mongoose.Schema.Types.Mixed = any JavaScript value (object, array, string, etc.)
      // We store the complete Gemini JSON response here without a sub-schema.
      // This gives flexibility — if we add new fields to the Gemini response later,
      // they are automatically stored without schema migrations.
      type: mongoose.Schema.Types.Mixed,
      required: [true, 'result is required — the Gemini analysis output'],
    },

    atsScore: {
      type: Number,
      required: [true, 'atsScore is required'],
      min: [0, 'ATS score cannot be negative'],
      max: [100, 'ATS score cannot exceed 100'],
      // Extracted from result.ats_score for fast sorting.
      // Without this, sorting analyses by score would require reading
      // and parsing the entire Mixed result field for every document.
    },
  },
  {
    // timestamps: true adds createdAt and updatedAt automatically.
    // createdAt is used in the compound index and the score history chart.
    timestamps: true,
  }
);

// ─── Compound Index ────────────────────────────────────────────────────────────

/**
 * Compound index optimizing the score history query:
 *   Analysis.find({ userId: '...', jobTitle: 'Software Engineer' }).sort({ createdAt: 1 })
 *
 * Index field order follows the ESR rule:
 *   - userId (Equality: we always filter on exactly one user)
 *   - jobTitle (Equality: we filter on exactly one job title)
 *   - createdAt (Sort: we sort chronologically)
 *
 * With this index, MongoDB navigates the B-tree to (userId, jobTitle) directly,
 * then reads documents in createdAt order — no collection scan, no in-memory sort.
 *
 * The -1 (descending) on createdAt is for the history list query.
 * MongoDB can also use this index in reverse (ascending) for the chart query.
 */
AnalysisSchema.index({ userId: 1, jobTitle: 1, createdAt: -1 });

// ─── toJSON: Remove Internal Fields ───────────────────────────────────────────

AnalysisSchema.set('toJSON', {
  transform(doc, ret) {
    // Remove Mongoose's internal version key from API responses
    delete ret.__v;
    return ret;
  },
});

// ─── Model Export ─────────────────────────────────────────────────────────────

const Analysis = mongoose.model('Analysis', AnalysisSchema);

export default Analysis;