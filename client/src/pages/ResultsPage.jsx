/**
 * ResultsPage.jsx
 *
 * SESSION 7 CHANGES:
 *   - ScoreHistory added above ATSScore (passes jobTitle prop)
 *   - InterviewSandbox replaces the dashed placeholder
 *   - "Tailor for This Job" button added below ImprovementList
 *   - Modal component shows tailoring results when button is clicked
 */

import { useState } from 'react';
import { useLocation, useNavigate, Navigate } from 'react-router-dom';
import {
  ArrowLeft, RefreshCw, CalendarDays, Briefcase, Tag, Wand2,
} from 'lucide-react';
import toast from 'react-hot-toast';

import ATSScore from '../components/results/ATSScore.jsx';
import SkillsPanel from '../components/results/SkillsPanel.jsx';
import SectionFeedback from '../components/results/SectionFeedback.jsx';
import JobMatches from '../components/results/JobMatches.jsx';
import KeywordCloud from '../components/results/KeywordCloud.jsx';
import ImprovementList from '../components/results/ImprovementList.jsx';
import ScoreHistory from '../components/results/ScoreHistory.jsx';
import InterviewSandbox from '../components/results/InterviewSandbox.jsx';
import Modal from '../components/ui/Modal.jsx';
import Button from '../components/ui/Button.jsx';
import api from '../services/api.js';

/**
 * Formats ISO date string to human-readable.
 */
const formatDate = (dateString) => {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('en-IN', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
};

// ─── Tailoring Modal Content ──────────────────────────────────────────────────

/**
 * Renders the tailoring results inside the Modal.
 * Three sections: summary rewrite, experience bullet rewrites, skills to add.
 */
const TailoringContent = ({ tailoringData }) => {
  const [copiedKey, setCopiedKey] = useState(null);

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success('Copied!');
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      toast.error('Copy failed — select text manually.');
    }
  };

  return (
    <div className="space-y-8">

      {/* Section 1: Optimized Summary */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-[#FAFAFA]">Optimized Summary</h3>
          <button
            onClick={() => handleCopy(tailoringData.summary_rewrite, 'summary')}
            className="text-xs text-[#8B5CF6] hover:text-[#A78BFA] transition-colors"
          >
            {copiedKey === 'summary' ? '✓ Copied' : 'Copy'}
          </button>
        </div>
        <blockquote className="text-sm text-[#9CA3AF] leading-relaxed pl-4 border-l-2 border-[#8B5CF6] bg-[#1A1830] rounded-r-lg py-3 pr-3">
          {tailoringData.summary_rewrite}
        </blockquote>
      </div>

      {/* Section 2: Experience Bullet Rewrites */}
      {tailoringData.experience_rewrites?.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-[#FAFAFA] mb-4">Improved Experience Bullets</h3>
          <div className="space-y-5">
            {tailoringData.experience_rewrites.map((item, index) => (
              <div key={index} className="space-y-2">
                {/* Original */}
                <div>
                  <p className="text-[10px] font-semibold text-[#6B7280] uppercase tracking-wide mb-1">Original</p>
                  <p className="text-xs text-[#6B7280] leading-relaxed line-through">
                    {item.original}
                  </p>
                </div>
                {/* Rewrite */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <p className="text-[10px] font-semibold text-[#22C55E] uppercase tracking-wide">Rewritten</p>
                    <button
                      onClick={() => handleCopy(item.rewrite, `rewrite-${index}`)}
                      className="text-[10px] text-[#8B5CF6] hover:text-[#A78BFA] transition-colors"
                    >
                      {copiedKey === `rewrite-${index}` ? '✓ Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-sm text-[#FAFAFA] leading-relaxed pl-3 border-l-2 border-[#22C55E]">
                    {item.rewrite}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Section 3: Skills to Add */}
      {tailoringData.skills_to_add?.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-[#FAFAFA] mb-3">Skills to Add to Your Resume</h3>
          <div className="flex flex-wrap gap-2">
            {tailoringData.skills_to_add.map((skill) => (
              <span
                key={skill}
                className="px-3 py-1.5 rounded-full text-xs font-medium"
                style={{
                  background: 'rgba(139, 92, 246, 0.12)',
                  color: '#A78BFA',
                  border: '1px solid rgba(139, 92, 246, 0.25)',
                }}
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Main Page ────────────────────────────────────────────────────────────────

const ResultsPage = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Tailoring state
  const [tailorLoading, setTailorLoading] = useState(false);
  const [tailorData, setTailorData] = useState(null);
  const [showTailorModal, setShowTailorModal] = useState(false);

  const analysis = location.state?.analysis;

  if (!analysis) return <Navigate to="/analyze" replace />;

  const geminiResult = analysis.result || {};
  const score = geminiResult.ats_score ?? 0;
  const reasoning = geminiResult.ats_reasoning ?? '';
  const matchedSkills = geminiResult.matched_skills ?? [];
  const missingSkills = geminiResult.missing_skills ?? [];
  const sectionFeedback = geminiResult.section_feedback ?? {};
  const topJobMatches = geminiResult.top_job_matches ?? [];
  const keywordAnalysis = geminiResult.keyword_analysis ?? { found: [], missing: [] };
  const improvementSuggestions = geminiResult.improvement_suggestions ?? [];

  // The tailor button only shows if a job description was submitted
  // and we have the stored resumeText to send
  const canTailor = Boolean(analysis.jobDescription && analysis.jobDescription.trim().length > 30);

  const handleTailor = async () => {
    setTailorLoading(true);
    try {
      const response = await api.post('/resume/tailor', {
        resumeText: analysis.resumeText,
        jobDescription: analysis.jobDescription,
      });
      setTailorData(response.data.data.tailoring);
      setShowTailorModal(true);
    } catch (err) {
      const message = err.response?.data?.message || 'Tailoring failed. Please try again.';
      toast.error(message);
    } finally {
      setTailorLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#06050E] py-8 px-4">
      <div className="max-w-6xl mx-auto">

        {/* ── Page Header ──────────────────────────────────────────────────── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-xl font-semibold text-[#FAFAFA]">Analysis Results</h1>
            <div className="flex flex-wrap items-center gap-3 mt-2">
              {analysis.jobTitle && (
                <span className="flex items-center gap-1.5 text-xs text-[#9CA3AF]">
                  <Briefcase size={12} className="text-[#8B5CF6]" />
                  {analysis.jobTitle}
                </span>
              )}
              {analysis.versionLabel && (
                <span className="flex items-center gap-1.5 text-xs text-[#9CA3AF]">
                  <Tag size={12} className="text-[#8B5CF6]" />
                  {analysis.versionLabel}
                </span>
              )}
              {analysis.createdAt && (
                <span className="flex items-center gap-1.5 text-xs text-[#6B7280]">
                  <CalendarDays size={12} />
                  {formatDate(analysis.createdAt)}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => navigate('/history')} className="text-sm py-2 px-4">
              <ArrowLeft size={15} />
              History
            </Button>
            <Button variant="primary" onClick={() => navigate('/analyze')} className="text-sm py-2 px-4">
              <RefreshCw size={15} />
              Analyze Another
            </Button>
          </div>
        </div>

        {/* ── Main Two-Column Grid ──────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left column — 2 of 3 grid columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* Score history chart (only shows for jobTitle-tagged analyses with 2+ versions) */}
            <ScoreHistory jobTitle={analysis.jobTitle} />

            {/* ATS Score — visual centerpiece */}
            <ATSScore
              score={score}
              reasoning={reasoning}
              matchedCount={matchedSkills.length}
              missingCount={missingSkills.length}
            />

            {/* Skills: matched vs missing */}
            <SkillsPanel matchedSkills={matchedSkills} missingSkills={missingSkills} />

            {/* Section feedback accordion */}
            <SectionFeedback sectionFeedback={sectionFeedback} />
          </div>

          {/* Right column — 1 of 3 grid columns */}
          <div className="space-y-6">
            {/* Job role matches */}
            <JobMatches topJobMatches={topJobMatches} />

            {/* Keyword analysis */}
            <KeywordCloud keywordAnalysis={keywordAnalysis} />

            {/* Improvement suggestions */}
            <ImprovementList improvementSuggestions={improvementSuggestions} />

            {/* Tailor for This Job button — only when JD was provided */}
            {canTailor && (
              <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Wand2 size={16} className="text-[#A78BFA]" />
                  <h3 className="text-sm font-semibold text-[#FAFAFA]">JD Tailoring Mode</h3>
                </div>
                <p className="text-xs text-[#9CA3AF] mb-4 leading-relaxed">
                  Get AI-rewritten summary and experience bullets with the job description keywords naturally incorporated.
                </p>
                <Button
                  variant="secondary"
                  loading={tailorLoading}
                  onClick={handleTailor}
                  className="w-full py-2.5 text-sm"
                >
                  <Wand2 size={15} />
                  {tailorLoading ? 'Tailoring...' : 'Tailor for This Job'}
                </Button>
              </div>
            )}

            {/* Interview Sandbox — replaces dashed placeholder */}
            <InterviewSandbox
              missingSkills={missingSkills}
              jobTitle={analysis.jobTitle || ''}
            />
          </div>

        </div>

        {/* ── Bottom CTA ───────────────────────────────────────────────────── */}
        <div className="mt-10 flex justify-center">
          <Button variant="secondary" onClick={() => navigate('/analyze')} className="px-8 py-3 text-sm">
            <RefreshCw size={16} />
            Analyze Another Resume
          </Button>
        </div>

      </div>

      {/* ── Tailoring Results Modal ──────────────────────────────────────── */}
      <Modal
        isOpen={showTailorModal}
        onClose={() => setShowTailorModal(false)}
        title="JD-Tailored Resume Content"
        size="lg"
      >
        {tailorData && <TailoringContent tailoringData={tailorData} />}
      </Modal>
    </div>
  );
};

export default ResultsPage;