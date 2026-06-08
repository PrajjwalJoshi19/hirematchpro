/**
 * ATSScore.jsx
 *
 * The visual centerpiece of the results page.
 * Animated SVG circular progress meter showing the ATS score.
 *
 * Animation: strokeDashoffset starts at full circumference (empty circle)
 * and transitions to the score-proportional value over 1.5 seconds.
 * The 100ms delay triggers after the first paint so the browser
 * can animate from the empty state rather than starting already filled.
 *
 * Props:
 *   score       — number 0-100: the ATS score from Gemini
 *   reasoning   — string: explanation of the score
 *   matchedCount — number: count of matched skills (for stat chip)
 *   missingCount — number: count of missing skills (for stat chip)
 */

import { useState, useEffect } from 'react';
import { CheckCircle, XCircle } from 'lucide-react';

// The full circumference of a circle with radius 80
// Formula: 2 * Math.PI * 80 = 502.6548...
const CIRCUMFERENCE = 502.65;

/**
 * Returns the stroke color hex for a given score value.
 * Matches the design system score color ranges.
 */
const getScoreColor = (score) => {
  if (score >= 80) return '#22C55E'; // high — emerald green
  if (score >= 50) return '#F59E0B'; // medium — amber
  return '#EF4444';                  // low — red
};

/**
 * Returns a human-readable label for the score range.
 */
const getScoreLabel = (score) => {
  if (score >= 80) return 'Strong Match';
  if (score >= 50) return 'Moderate Match';
  return 'Needs Improvement';
};

/**
 * @param {{
 *   score: number,
 *   reasoning: string,
 *   matchedCount: number,
 *   missingCount: number
 * }} props
 */
const ATSScore = ({ score, reasoning, matchedCount, missingCount }) => {
  const color = getScoreColor(score);

  // strokeDashoffset controls how much of the circle is visible.
  // Start at CIRCUMFERENCE (empty circle) so the animation plays from 0.
  const [dashOffset, setDashOffset] = useState(CIRCUMFERENCE);

  useEffect(() => {
    // Wait one frame after mount before setting the target offset.
    // This ensures the browser has painted the empty circle first,
    // making the CSS transition visible.
    const timer = setTimeout(() => {
      // dashoffset = circumference × (1 - score/100)
      // score 0   → offset = 502.65 (empty)
      // score 50  → offset = 251.33 (half filled)
      // score 100 → offset = 0      (fully filled)
      setDashOffset(CIRCUMFERENCE * (1 - score / 100));
    }, 150);

    return () => clearTimeout(timer);
  }, [score]);

  return (
    <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-6">
      {/* Title row */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-base font-semibold text-[#FAFAFA]">ATS Score Analysis</h2>
        <span
          className="text-xs font-semibold px-3 py-1 rounded-full"
          style={{
            background: `${color}20`,   // 20 = 12.5% opacity in hex
            color: color,
          }}
        >
          {getScoreLabel(score)}
        </span>
      </div>

      {/* SVG circle + stats — side by side */}
      <div className="flex flex-col sm:flex-row items-center gap-8">

        {/* SVG Progress Ring */}
        <div className="flex-shrink-0">
          <svg
            viewBox="0 0 200 200"
            width="200"
            height="200"
            aria-label={`ATS Score: ${score} out of 100`}
          >
            {/* Background track — the gray ring behind the score ring */}
            <circle
              cx="100"
              cy="100"
              r="80"
              fill="none"
              stroke="#1E1C36"
              strokeWidth="12"
              strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            />

            {/* Score ring — animates from empty to score percentage */}
            <circle
              cx="100"
              cy="100"
              r="80"
              fill="none"
              stroke={color}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              strokeDashoffset={dashOffset}
              // rotate(-90, cx, cy) moves the starting point from 3-o'clock to 12-o'clock
              transform="rotate(-90, 100, 100)"
              style={{
                transition: 'stroke-dashoffset 1.5s ease-out',
              }}
            />

            {/* Score number — centered inside the ring */}
            <text
              x="100"
              y="92"
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="48"
              fontWeight="700"
              fill={color}
              fontFamily="Outfit, sans-serif"
            >
              {score}
            </text>

            {/* "/100" label */}
            <text
              x="100"
              y="120"
              textAnchor="middle"
              fontSize="13"
              fill="#6B7280"
              fontFamily="Outfit, sans-serif"
            >
              out of 100
            </text>
          </svg>
        </div>

        {/* Stat chips + reasoning */}
        <div className="flex-1 space-y-4">
          {/* Matched and Missing chips */}
          <div className="flex flex-wrap gap-3">
            {/* Matched count chip */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#22C55E]/10 border border-[#22C55E]/20">
              <CheckCircle size={16} className="text-[#22C55E]" />
              <span className="text-sm font-semibold text-[#22C55E]">{matchedCount}</span>
              <span className="text-xs text-[#22C55E]/80">Matched</span>
            </div>

            {/* Missing count chip */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#EF4444]/10 border border-[#EF4444]/20">
              <XCircle size={16} className="text-[#EF4444]" />
              <span className="text-sm font-semibold text-[#EF4444]">{missingCount}</span>
              <span className="text-xs text-[#EF4444]/80">Missing</span>
            </div>
          </div>

          {/* Reasoning text */}
          <div className="p-4 rounded-xl bg-[#1A1830] border border-[#2D2B4E]">
            <p className="text-xs font-medium text-[#6B7280] uppercase tracking-wide mb-2">Score Reasoning</p>
            <p className="text-sm text-[#9CA3AF] leading-relaxed">{reasoning}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ATSScore;
