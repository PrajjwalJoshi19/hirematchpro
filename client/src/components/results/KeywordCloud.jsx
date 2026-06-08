/**
 * KeywordCloud.jsx
 *
 * Displays two groups of keywords: found (green) and missing (gray outlined).
 * Compact pill chips arranged in a wrapping flex layout.
 *
 * Props:
 *   keywordAnalysis — { found: string[], missing: string[] }
 */

import { Tag, TagIcon } from 'lucide-react';

/**
 * @param {{ keywordAnalysis: { found: string[], missing: string[] } }} props
 */
const KeywordCloud = ({ keywordAnalysis = { found: [], missing: [] } }) => {
  const found = keywordAnalysis.found || [];
  const missing = keywordAnalysis.missing || [];

  return (
    <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-6">
      <h2 className="text-base font-semibold text-[#FAFAFA] mb-5">Keyword Analysis</h2>

      <div className="space-y-5">
        {/* ── Found Keywords ──────────────────────────────────────────── */}
        <div>
          {/* Section label with count badge */}
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-semibold text-[#22C55E] uppercase tracking-wide">
              Found in Resume
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#22C55E]/15 text-[#22C55E]">
              {found.length}
            </span>
          </div>

          {/* Keyword chips — emerald */}
          <div className="flex flex-wrap gap-2">
            {found.map((keyword) => (
              <span
                key={keyword}
                className="px-2.5 py-1 rounded-full text-xs font-medium"
                style={{
                  background: 'rgba(34, 197, 94, 0.12)',
                  color: '#22C55E',
                  border: '1px solid rgba(34, 197, 94, 0.2)',
                }}
              >
                {keyword}
              </span>
            ))}
            {found.length === 0 && (
              <p className="text-xs text-[#6B7280]">No matching keywords detected</p>
            )}
          </div>
        </div>

        {/* Divider */}
        <div className="h-px bg-[#1E1C36]" />

        {/* ── Missing Keywords ─────────────────────────────────────────── */}
        <div>
          {/* Section label with count badge */}
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xs font-semibold text-[#6B7280] uppercase tracking-wide">
              Missing from Resume
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#2D2B4E] text-[#9CA3AF]">
              {missing.length}
            </span>
          </div>

          {/* Keyword chips — gray outlined */}
          <div className="flex flex-wrap gap-2">
            {missing.map((keyword) => (
              <span
                key={keyword}
                className="px-2.5 py-1 rounded-full text-xs font-medium text-[#9CA3AF]"
                style={{
                  background: 'transparent',
                  border: '1px solid #2D2B4E',
                }}
              >
                {keyword}
              </span>
            ))}
            {missing.length === 0 && (
              <p className="text-xs text-[#22C55E]">All important keywords are present!</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default KeywordCloud;