/**
 * InterviewSandbox.jsx
 *
 * Generates targeted interview questions for each missing skill
 * that is high or medium importance.
 *
 * Flow:
 *   1. Component renders with a "Generate Questions" button
 *   2. On click: POST /api/v1/resume/interview-questions with missingSkills
 *   3. Loading state while Gemini processes
 *   4. Questions render in an accordion (one card per skill)
 *   5. Each card: question in styled blockquote + talking point + copy button
 *
 * Props:
 *   missingSkills — Array<{ skill: string, importance: 'high'|'medium'|'low' }>
 *   jobTitle      — string: for logging/display context
 */

import { useState } from 'react';
import { Sparkles, ChevronDown, Copy, Check, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api.js';
import Button from '../ui/Button.jsx';

// Importance badge styling — matches SkillsPanel colors
const IMPORTANCE_CONFIG = {
  high:   { label: 'HIGH',   color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
  medium: { label: 'MED',    color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
  low:    { label: 'LOW',    color: '#9CA3AF', bg: 'rgba(107,114,128,0.12)' },
};

/**
 * Individual question card — accordion style.
 */
const QuestionCard = ({ skill, importance, question, talkingPoint }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const config = IMPORTANCE_CONFIG[importance] || IMPORTANCE_CONFIG.low;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(question);
      setCopied(true);
      toast.success('Question copied!');
      // Reset copy icon after 2 seconds
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Copy failed — please select the text manually.');
    }
  };

  return (
    <div className={`rounded-xl border transition-colors duration-200 ${
      isOpen ? 'border-[#8B5CF6]/40 bg-[#1A1830]' : 'border-[#2D2B4E] bg-[#100F1C]'
    }`}>
      {/* Card header */}
      <div
        className="flex items-center gap-3 p-4 cursor-pointer select-none"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        {/* Skill name */}
        <span className="text-sm font-medium text-[#FAFAFA] flex-1">{skill}</span>

        {/* Importance badge */}
        <span
          className="text-[10px] font-bold px-2 py-0.5 rounded-full"
          style={{ background: config.bg, color: config.color }}
        >
          {config.label}
        </span>

        {/* Chevron */}
        <ChevronDown
          size={15}
          className={`text-[#6B7280] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
        />
      </div>

      {/* Card body */}
      {isOpen && (
        <div className="px-4 pb-5 space-y-4">
          <div className="h-px bg-[#2D2B4E]" />

          {/* Question in blockquote */}
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2">
              Interview Question
            </p>
            <blockquote
              className="italic text-sm text-[#FAFAFA] leading-relaxed pl-4 border-l-2 border-[#8B5CF6]"
            >
              {question}
            </blockquote>

            {/* Copy button */}
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 mt-3 text-xs text-[#6B7280] hover:text-[#FAFAFA] transition-colors"
            >
              {copied
                ? <Check size={13} className="text-[#22C55E]" />
                : <Copy size={13} />
              }
              {copied ? 'Copied!' : 'Copy question'}
            </button>
          </div>

          {/* Talking point */}
          <div>
            <p className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide mb-2">
              Talking Point
            </p>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">{talkingPoint}</p>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Main Component ────────────────────────────────────────────────────────────

/**
 * @param {{
 *   missingSkills: Array<{ skill: string, importance: string }>,
 *   jobTitle: string
 * }} props
 */
const InterviewSandbox = ({ missingSkills = [], jobTitle = '' }) => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);

  // Filter to only high and medium importance skills — same logic as backend
  const relevantSkills = missingSkills.filter(
    (s) => s.importance === 'high' || s.importance === 'medium'
  );

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const response = await api.post('/resume/interview-questions', {
        missingSkills: relevantSkills,
      });
      setQuestions(response.data.data.questions);
      setGenerated(true);
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to generate questions. Please try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-6">
      {/* Header */}
      <div className="flex items-center gap-2 mb-5">
        <Sparkles size={16} className="text-[#F97316]" />
        <h2 className="text-base font-semibold text-[#FAFAFA]">
          Interview Prep Based on Your Skill Gaps
        </h2>
      </div>

      {/* No relevant skills case */}
      {relevantSkills.length === 0 && (
        <div className="text-center py-6">
          <p className="text-sm text-[#22C55E] font-medium">No high or medium priority skill gaps detected.</p>
          <p className="text-xs text-[#6B7280] mt-1">Your resume is well-aligned with the job requirements.</p>
        </div>
      )}

      {/* Generate button — shown before generation */}
      {relevantSkills.length > 0 && !generated && (
        <div>
          <p className="text-sm text-[#9CA3AF] mb-5">
            Get one targeted interview question for each of your <span className="text-[#FAFAFA] font-medium">{relevantSkills.length}</span> high-priority skill gaps — plus a talking point to guide your answer.
          </p>
          <Button
            variant="primary"
            loading={loading}
            onClick={handleGenerate}
            className="w-full py-3 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Generating questions...
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Generate Interview Questions
              </>
            )}
          </Button>
        </div>
      )}

      {/* Generated questions list */}
      {generated && (
        <div className="space-y-3">
          {questions.length === 0 ? (
            <p className="text-sm text-[#6B7280] text-center py-4">
              No questions generated — all missing skills may be low priority.
            </p>
          ) : (
            <>
              <p className="text-xs text-[#6B7280] mb-4">
                {questions.length} question{questions.length !== 1 ? 's' : ''} generated — click any skill to expand.
              </p>
              {questions.map(({ skill, question, talking_point, importance }) => (
                <QuestionCard
                  key={skill}
                  skill={skill}
                  importance={
                    relevantSkills.find((s) => s.skill === skill)?.importance || 'medium'
                  }
                  question={question}
                  talkingPoint={talking_point}
                />
              ))}

              {/* Regenerate option */}
              <button
                onClick={() => { setGenerated(false); setQuestions([]); }}
                className="text-xs text-[#6B7280] hover:text-[#9CA3AF] transition-colors mt-2 w-full text-center"
              >
                Regenerate questions
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default InterviewSandbox;