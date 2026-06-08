/**
 * ImprovementList.jsx
 *
 * Numbered list of improvement suggestions from Gemini.
 * Each card has a violet number circle on the left and a violet left border.
 * Cards have a subtle background on hover.
 *
 * Props:
 *   improvementSuggestions — string[] from Gemini result.improvement_suggestions
 */

import { Lightbulb } from 'lucide-react';

/**
 * @param {{ improvementSuggestions: string[] }} props
 */
const ImprovementList = ({ improvementSuggestions = [] }) => {
  return (
    <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-6">
      {/* Header */}
      <div className="flex items-center gap-2 mb-5">
        <Lightbulb size={16} className="text-[#F97316]" />
        <h2 className="text-base font-semibold text-[#FAFAFA]">Improvement Priorities</h2>
      </div>

      <div className="space-y-3">
        {improvementSuggestions.map((suggestion, index) => (
          <div
            key={index}
            className="
              flex gap-4 p-4 rounded-xl
              bg-[#100F1C] hover:bg-[#1A1830]
              transition-colors duration-200
              border border-[#2D2B4E]
            "
            style={{
              // Violet left border to draw attention to each item
              borderLeft: '3px solid #8B5CF6',
            }}
          >
            {/* Number circle */}
            <div className="
              flex-shrink-0 w-7 h-7 rounded-full
              bg-[#8B5CF6] flex items-center justify-center
            ">
              <span className="text-xs font-bold text-white">{index + 1}</span>
            </div>

            {/* Suggestion text */}
            <p className="text-sm text-[#9CA3AF] leading-relaxed pt-0.5">{suggestion}</p>
          </div>
        ))}

        {improvementSuggestions.length === 0 && (
          <p className="text-sm text-[#6B7280]">No improvement suggestions available.</p>
        )}
      </div>
    </div>
  );
};

export default ImprovementList;
