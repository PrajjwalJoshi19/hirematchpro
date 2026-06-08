/**
 * SkillsPanel.jsx
 *
 * Two-column panel showing matched and missing skills as colored chips.
 *
 * Matched skills: emerald green — the user has these, good news
 * Missing skills: colored by importance (high=red, medium=amber, low=gray)
 *                 each chip has a small importance badge (HIGH, MED, LOW)
 *
 * Props:
 *   matchedSkills — string[] from Gemini result.matched_skills
 *   missingSkills — Array<{ skill: string, importance: 'high'|'medium'|'low' }>
 */

import { CheckCircle2, AlertCircle } from 'lucide-react';

// Style configuration for each importance level
// Defines the chip background, text color, and badge label
const IMPORTANCE_CONFIG = {
  high: {
    chipBg: 'rgba(239, 68, 68, 0.12)',
    textColor: '#EF4444',
    borderColor: 'rgba(239, 68, 68, 0.25)',
    badgeText: 'HIGH',
  },
  medium: {
    chipBg: 'rgba(245, 158, 11, 0.12)',
    textColor: '#F59E0B',
    borderColor: 'rgba(245, 158, 11, 0.25)',
    badgeText: 'MED',
  },
  low: {
    chipBg: 'rgba(107, 114, 128, 0.12)',
    textColor: '#9CA3AF',
    borderColor: 'rgba(107, 114, 128, 0.25)',
    badgeText: 'LOW',
  },
};

/**
 * @param {{
 *   matchedSkills: string[],
 *   missingSkills: Array<{ skill: string, importance: string }>
 * }} props
 */
const SkillsPanel = ({ matchedSkills = [], missingSkills = [] }) => {
  return (
    <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-6">
      <h2 className="text-base font-semibold text-[#FAFAFA] mb-5">Skill Analysis</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

        {/* ── Matched Skills Column ───────────────────────────────────────── */}
        <div>
          {/* Column header */}
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle2 size={16} className="text-[#22C55E]" />
            <span className="text-sm font-medium text-[#FAFAFA]">Matched Skills</span>
            {/* Count badge */}
            <span className="ml-auto text-xs font-semibold text-[#22C55E] bg-[#22C55E]/10 px-2 py-0.5 rounded-full">
              {matchedSkills.length}
            </span>
          </div>

          {/* Skill chips */}
          <div className="flex flex-wrap gap-2">
            {matchedSkills.map((skill) => (
              <span
                key={skill}
                className="px-3 py-1.5 rounded-full text-xs font-medium"
                style={{
                  background: 'rgba(34, 197, 94, 0.12)',
                  color: '#22C55E',
                  border: '1px solid rgba(34, 197, 94, 0.25)',
                }}
              >
                {skill}
              </span>
            ))}
            {matchedSkills.length === 0 && (
              <p className="text-xs text-[#6B7280]">No matched skills detected</p>
            )}
          </div>
        </div>

        {/* ── Missing Skills Column ───────────────────────────────────────── */}
        <div>
          {/* Column header */}
          <div className="flex items-center gap-2 mb-3">
            <AlertCircle size={16} className="text-[#EF4444]" />
            <span className="text-sm font-medium text-[#FAFAFA]">Missing Skills</span>
            {/* Count badge */}
            <span className="ml-auto text-xs font-semibold text-[#EF4444] bg-[#EF4444]/10 px-2 py-0.5 rounded-full">
              {missingSkills.length}
            </span>
          </div>

          {/* Skill chips with importance badge */}
          <div className="flex flex-wrap gap-2">
            {missingSkills.map(({ skill, importance }) => {
              const config = IMPORTANCE_CONFIG[importance] || IMPORTANCE_CONFIG.low;
              return (
                <span
                  key={skill}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium"
                  style={{
                    background: config.chipBg,
                    color: config.textColor,
                    border: `1px solid ${config.borderColor}`,
                  }}
                >
                  {skill}
                  {/* Importance badge — small pill on the right edge of the chip */}
                  <span
                    className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                    style={{
                      background: `${config.textColor}25`,
                      color: config.textColor,
                    }}
                  >
                    {config.badgeText}
                  </span>
                </span>
              );
            })}
            {missingSkills.length === 0 && (
              <p className="text-xs text-[#6B7280]">No missing skills — excellent match!</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default SkillsPanel;