/**
 * HistoryPage.jsx
 *
 * Shows all past resume analyses for the authenticated user.
 *
 * Features:
 *   - Loads analyses on mount (without result/resumeText fields for speed)
 *   - Client-side search filter by job title
 *   - Grid of analysis cards with score badge, version, date, snippet
 *   - View button: fetches full analysis by ID → navigates to /results
 *   - Delete button: confirms then calls DELETE endpoint → removes from list
 *   - Loading skeleton while fetching
 *   - Empty state with CTA
 *
 * Why we fetch by ID on View click:
 *   The history list endpoint excludes 'result' (the Gemini JSON) for performance.
 *   ResultsPage needs the full result. So we do a single GET /resume/:id on click.
 */

import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  History, Search, Trash2, ExternalLink,
   Tag, CalendarDays, AlertCircle, PlusCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api.js';
import Skeleton from '../components/ui/Skeleton.jsx';
import Button from '../components/ui/Button.jsx';

/**
 * Returns score color hex for badge coloring.
 */
const getScoreColor = (score) => {
  if (score >= 80) return '#22C55E';
  if (score >= 50) return '#F59E0B';
  return '#EF4444';
};

/**
 * Formats ISO date string to readable format.
 * e.g. "Jan 15, 2025"
 */
const formatDate = (dateString) => {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};


// ─── Analysis Card ─────────────────────────────────────────────────────────────

/**
 * Individual card for one analysis in the history grid.
 */
const AnalysisCard = ({ analysis, onView, onDelete, isViewLoading, isDeleteLoading }) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const scoreColor = getScoreColor(analysis.atsScore);

  return (
    <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-5 flex flex-col gap-4 hover:border-[#8B5CF6]/30 transition-colors duration-200">
      {/* Card header: job title + score badge */}
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold text-[#FAFAFA] leading-tight truncate">
          {analysis.jobTitle || 'General Analysis'}
        </h3>
        {/* ATS Score badge */}
        <span
          className="flex-shrink-0 text-sm font-bold px-3 py-1 rounded-full"
          style={{
            background: `${scoreColor}18`,
            color: scoreColor,
            border: `1px solid ${scoreColor}30`,
          }}
        >
          {analysis.atsScore}
        </span>
      </div>

      {/* Metadata row: version + date */}
      <div className="flex flex-wrap items-center gap-3">
        {analysis.versionLabel && (
          <span className="flex items-center gap-1.5 text-xs text-[#9CA3AF]">
            <Tag size={11} className="text-[#8B5CF6]" />
            {analysis.versionLabel}
          </span>
        )}
        <span className="flex items-center gap-1.5 text-xs text-[#6B7280]">
          <CalendarDays size={11} />
          {formatDate(analysis.createdAt)}
        </span>
      </div>

      {/* ATS Reasoning snippet — ats_reasoning comes from result but we don't have it here.
          Use a generic placeholder since history excludes the result field. */}
      <p className="text-xs text-[#6B7280] leading-relaxed">
        Score {analysis.atsScore}/100 for {analysis.jobTitle || 'this role'}. View the full analysis for detailed feedback and skill gaps.
      </p>

      {/* Action buttons */}
      <div className="flex items-center gap-2 mt-auto">
        {/* View button — fetches full analysis then navigates */}
        <Button
          variant="primary"
          onClick={() => onView(analysis._id)}
          loading={isViewLoading}
          className="flex-1 text-xs py-2"
        >
          <ExternalLink size={13} />
          View Analysis
        </Button>

        {/* Delete button — inline confirm state */}
        {!confirmDelete ? (
          <Button
            variant="danger"
            onClick={() => setConfirmDelete(true)}
            className="text-xs py-2 px-3"
          >
            <Trash2 size={13} />
          </Button>
        ) : (
          <div className="flex items-center gap-1">
            <Button
              variant="danger"
              onClick={() => { onDelete(analysis._id); setConfirmDelete(false); }}
              loading={isDeleteLoading}
              className="text-xs py-2 px-3"
            >
              {isDeleteLoading ? '' : 'Yes, delete'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => setConfirmDelete(false)}
              className="text-xs py-2 px-2"
            >
              No
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Loading Skeleton Grid ────────────────────────────────────────────────────

const HistorySkeleton = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
    {[1, 2, 3, 4, 5, 6].map((i) => (
      <div key={i} className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-5 space-y-4">
        <div className="flex justify-between">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-6 w-12 rounded-full" />
        </div>
        <div className="flex gap-3">
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/4" />
        <div className="flex gap-2">
          <Skeleton className="h-8 flex-1 rounded-lg" />
          <Skeleton className="h-8 w-10 rounded-lg" />
        </div>
      </div>
    ))}
  </div>
);

// ─── Main Page ────────────────────────────────────────────────────────────────

const HistoryPage = () => {
  const navigate = useNavigate();

  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  // Track which card's View or Delete button is in loading state
  const [viewLoadingId, setViewLoadingId] = useState(null);
  const [deleteLoadingId, setDeleteLoadingId] = useState(null);

  // Fetch all analyses on mount
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await api.get('/resume/history');
        setAnalyses(response.data.data.analyses);
      } catch {
        toast.error('Failed to load analysis history.');
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  // Client-side filter by job title
  const filteredAnalyses = analyses.filter((a) => {
    if (!searchQuery.trim()) return true;
    return (a.jobTitle || '').toLowerCase().includes(searchQuery.toLowerCase());
  });

  /**
   * Fetch the full analysis (with result field) and navigate to ResultsPage.
   * The history list excludes the result field for performance — we need
   * a separate GET /:id call to get the full document.
   */
  const handleView = async (analysisId) => {
    setViewLoadingId(analysisId);
    try {
      const response = await api.get(`/resume/${analysisId}`);
      const fullAnalysis = response.data.data.analysis;
      navigate('/results', { state: { analysis: fullAnalysis } });
    } catch {
      toast.error('Failed to load analysis. It may have been deleted.');
    } finally {
      setViewLoadingId(null);
    }
  };

  /**
   * Delete an analysis and remove it from local state immediately.
   * Optimistic update: we remove from UI first, show error if it fails.
   */
  const handleDelete = async (analysisId) => {
    setDeleteLoadingId(analysisId);
    try {
      await api.delete(`/resume/${analysisId}`);
      // Remove from local state — no need to re-fetch the entire list
      setAnalyses((prev) => prev.filter((a) => a._id !== analysisId));
      toast.success('Analysis deleted.');
    } catch {
      toast.error('Failed to delete analysis. Please try again.');
    } finally {
      setDeleteLoadingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#06050E] py-8 px-4">
      <div className="max-w-6xl mx-auto">

        {/* ── Page Header ────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <History size={20} className="text-[#8B5CF6]" />
              <h1 className="text-xl font-semibold text-[#FAFAFA]">My Analysis History</h1>
            </div>
            <p className="text-sm text-[#9CA3AF] mt-1">
              {loading ? 'Loading...' : `${analyses.length} total analysis${analyses.length !== 1 ? 'es' : ''}`}
            </p>
          </div>

          <Button
            variant="primary"
            onClick={() => navigate('/analyze')}
            className="text-sm py-2.5 px-5"
          >
            <PlusCircle size={15} />
            New Analysis
          </Button>
        </div>

        {/* ── Search / Filter ──────────────────────────────────────────────── */}
        {!loading && analyses.length > 0 && (
          <div className="relative mb-6 max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="text"
              placeholder="Filter by job title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="
                w-full pl-9 pr-4 py-2.5 rounded-xl
                bg-[#100F1C] text-sm text-[#FAFAFA]
                border border-[#2D2B4E]
                focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6]
                outline-none transition-colors
                placeholder:text-[#6B7280]
              "
            />
          </div>
        )}

        {/* ── Loading skeleton ──────────────────────────────────────────────── */}
        {loading && <HistorySkeleton />}

        {/* ── Empty state ──────────────────────────────────────────────────── */}
        {!loading && analyses.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-[#8B5CF6]/10 flex items-center justify-center mb-4">
              <History size={28} className="text-[#8B5CF6]" />
            </div>
            <h2 className="text-lg font-semibold text-[#FAFAFA] mb-2">No analyses yet</h2>
            <p className="text-sm text-[#9CA3AF] mb-6 max-w-xs">
              Upload your resume and a job description to get your first ATS score and skill gap report.
            </p>
            <Button variant="primary" onClick={() => navigate('/analyze')} className="px-8 py-3">
              Analyze My Resume
            </Button>
          </div>
        )}

        {/* ── No filter results ─────────────────────────────────────────────── */}
        {!loading && analyses.length > 0 && filteredAnalyses.length === 0 && (
          <div className="flex flex-col items-center py-12 text-center">
            <AlertCircle size={24} className="text-[#6B7280] mb-3" />
            <p className="text-sm text-[#9CA3AF]">
              No analyses match <span className="text-[#FAFAFA]">"{searchQuery}"</span>
            </p>
            <button
              onClick={() => setSearchQuery('')}
              className="text-xs text-[#8B5CF6] hover:text-[#A78BFA] mt-2 transition-colors"
            >
              Clear filter
            </button>
          </div>
        )}

        {/* ── Analysis grid ─────────────────────────────────────────────────── */}
        {!loading && filteredAnalyses.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredAnalyses.map((analysis) => (
              <AnalysisCard
                key={analysis._id}
                analysis={analysis}
                onView={handleView}
                onDelete={handleDelete}
                isViewLoading={viewLoadingId === analysis._id}
                isDeleteLoading={deleteLoadingId === analysis._id}
              />
            ))}
          </div>
        )}

      </div>
    </div>
  );
};

export default HistoryPage;
