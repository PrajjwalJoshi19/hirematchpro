/**
 * SectionFeedback.jsx
 *
 * Accordion cards for each resume section (summary, experience, skills, education, projects).
 * Clicking a section header expands it to show the score and specific feedback text.
 *
 * Accordion state: openSection tracks which section key is currently expanded.
 * Only one section is open at a time. Clicking an open section closes it.
 *
 * Props:
 *   sectionFeedback — the section_feedback object from Gemini result:
 *     {
 *       summary:    { score: number, feedback: string },
 *       experience: { score: number, feedback: string },
 *       skills:     { score: number, feedback: string },
 *       education:  { score: number, feedback: string },
 *       projects:   { score: number, feedback: string }
 *     }
 */

import { useState } from 'react';
import {
  AlignLeft,
  Briefcase,
  Code2,
  GraduationCap,
  FolderOpen,
  ChevronDown,
} from 'lucide-react';

// Section definitions: key (matches API response), display label, and icon component
const SECTIONS = [
  { key: 'summary',    label: 'Summary',    Icon: AlignLeft },
  { key: 'experience', label: 'Experience', Icon: Briefcase },
  { key: 'skills',     label: 'Skills',     Icon: Code2 },
  { key: 'education',  label: 'Education',  Icon: GraduationCap },
  { key: 'projects',   label: 'Projects',   Icon: FolderOpen },
];

/**
 * Returns stroke/fill color based on score value.
 */
const getScoreColor = (score) => {
  if (score >= 80) return '#22C55E';
  if (score >= 50) return '#F59E0B';
  return '#EF4444';
};

/**
 * @param {{ sectionFeedback: Object }} props
 */
const SectionFeedback = ({ sectionFeedback = {} }) => {
  // Tracks which section key is currently open, or null if all are closed
  const [openSection, setOpenSection] = useState(null);

  /**
   * Toggle accordion: open the clicked section, or close it if already open.
   */
  const toggleSection = (key) => {
    setOpenSection((prev) => (prev === key ? null : key));
  };

  return (
    <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-6">
      <h2 className="text-base font-semibold text-[#FAFAFA] mb-4">Section Feedback</h2>

      <div className="space-y-2">
        {SECTIONS.map(({ key, label, Icon }) => {
          const data = sectionFeedback[key];
          // Guard against missing data from Gemini — show placeholder values
          const score = data?.score ?? 0;
          const feedback = data?.feedback ?? 'No feedback available for this section.';
          const scoreColor = getScoreColor(score);
          const isOpen = openSection === key;

          return (
            <div
              key={key}
              className={`
                rounded-xl border transition-colors duration-200
                ${isOpen
                  ? 'border-[#8B5CF6]/40 bg-[#1A1830]'
                  : 'border-[#2D2B4E] bg-[#100F1C] hover:border-[#2D2B4E]/70'
                }
              `}
            >
              {/* ── Accordion Header (always visible) ──────────────────── */}
              <div
                onClick={() => toggleSection(key)}
                className="flex items-center gap-3 p-4 cursor-pointer select-none"
              >
                {/* Section icon */}
                <div className="w-7 h-7 rounded-lg bg-[#252340] flex items-center justify-center flex-shrink-0">
                  <Icon size={14} className="text-[#8B5CF6]" />
                </div>

                {/* Section label */}
                <span className="text-sm font-medium text-[#FAFAFA] flex-1">{label}</span>

                {/* Score bar — 80px wide, 6px tall */}
                <div className="w-20 h-1.5 rounded-full bg-[#2D2B4E] overflow-hidden mr-3">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${score}%`,
                      backgroundColor: scoreColor,
                    }}
                  />
                </div>

                {/* Numeric score */}
                <span
                  className="text-sm font-semibold w-8 text-right"
                  style={{ color: scoreColor }}
                >
                  {score}
                </span>

                {/* Chevron — rotates 180° when section is open */}
                <ChevronDown
                  size={16}
                  className={`text-[#6B7280] transition-transform duration-200 ml-1 ${
                    isOpen ? 'rotate-180' : 'rotate-0'
                  }`}
                />
              </div>

              {/* ── Accordion Body (only when open) ────────────────────── */}
              {isOpen && (
                <div className="px-4 pb-5">
                  {/* Divider */}
                  <div className="h-px bg-[#2D2B4E] mb-4" />

                  {/* Score displayed prominently */}
                  <div className="flex items-center gap-3 mb-3">
                    <span
                      className="text-3xl font-bold"
                      style={{ color: scoreColor }}
                    >
                      {score}
                    </span>
                    <span className="text-sm text-[#6B7280]">/ 100</span>
                  </div>

                  {/* Feedback text */}
                  <p className="text-sm text-[#9CA3AF] leading-relaxed">{feedback}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SectionFeedback;
