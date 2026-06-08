/**
 * JobMatches.jsx
 *
 * Three role match cards with animated horizontal gradient bars.
 * The gradient goes from violet (#8B5CF6) to cyan (#06B6D4).
 * Bars animate from 0% to their actual width on mount.
 *
 * Props:
 *   topJobMatches — Array<{ role: string, match_percentage: number }>
 */

import { useState, useEffect } from 'react';
import { Briefcase } from 'lucide-react';

/**
 * @param {{ topJobMatches: Array<{ role: string, match_percentage: number }> }} props
 */
const JobMatches = ({ topJobMatches = [] }) => {
  // Animate bars from 0% width on mount to actual percentage
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 150);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-6">
      {/* Header */}
      <div className="flex items-center gap-2 mb-5">
        <Briefcase size={16} className="text-[#8B5CF6]" />
        <h2 className="text-base font-semibold text-[#FAFAFA]">Top Job Role Matches</h2>
      </div>

      <div className="space-y-5">
        {topJobMatches.map((match, index) => (
          <div key={index}>
            {/* Role name and percentage */}
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-[#FAFAFA]">{match.role}</span>
              <span className="text-sm font-semibold text-[#8B5CF6]">
                {match.match_percentage}%
              </span>
            </div>

            {/* Gradient progress bar */}
            <div className="h-2 rounded-full bg-[#1A1830] overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  // Animate from 0% to actual width
                  width: mounted ? `${match.match_percentage}%` : '0%',
                  // Left-to-right gradient from primary violet to cyan
                  background: 'linear-gradient(to right, #8B5CF6, #06B6D4)',
                  transition: `width ${0.8 + index * 0.15}s ease-out`,
                }}
              />
            </div>
          </div>
        ))}

        {topJobMatches.length === 0 && (
          <p className="text-sm text-[#6B7280]">No job match data available.</p>
        )}
      </div>
    </div>
  );
};

export default JobMatches;