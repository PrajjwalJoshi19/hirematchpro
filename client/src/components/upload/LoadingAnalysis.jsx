/**
 * LoadingAnalysis.jsx
 *
 * Full-screen loading state shown while the analysis is processing.
 * The analysis takes 15-30 seconds (PDF parsing + Gemini AI).
 * A good loading state makes the wait feel purposeful.
 *
 * Features:
 *   - Three messages cycling every 2.5 seconds to show progress stages
 *   - Skeleton blocks matching the approximate shape of the results page
 *   - Clean center-aligned layout on the page background
 */

import { useState, useEffect } from 'react';
import Skeleton from '../ui/Skeleton.jsx';

const LOADING_MESSAGES = [
  'Parsing your PDF and extracting content...',
  'Analyzing your profile against the job requirements...',
  'Generating your personalized insights and recommendations...',
];

const LoadingAnalysis = () => {
  // Track which message to show (0, 1, 2, then back to 0)
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    // Cycle through messages every 2500ms
    const interval = setInterval(() => {
      // Functional update: prev is always the latest value, prevents stale closure
      setMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 2500);

    // Cleanup: clear the interval when this component unmounts.
    // Without this, the interval would keep running after navigation,
    // causing setState calls on an unmounted component.
    return () => clearInterval(interval);
  }, []); // empty array: set up once on mount, clean up on unmount

  return (
    <div className="w-full max-w-2xl mx-auto py-8">
      {/* Cycling message with animated dots */}
      <div className="flex flex-col items-center mb-10">
        {/* Spinner */}
        <div className="w-12 h-12 border-2 border-[#8B5CF6] border-t-transparent rounded-full animate-spin mb-6" />

        {/* Message — fades between messages (CSS transition on text change) */}
        <p className="text-base font-medium text-[#FAFAFA] text-center transition-all duration-500">
          {LOADING_MESSAGES[messageIndex]}
        </p>
        <p className="text-sm text-[#6B7280] mt-2 text-center">
          This usually takes 15–30 seconds. Please keep this tab open.
        </p>
      </div>

      {/* Skeleton preview of the results page layout */}
      {/* These blocks approximate the real results components: */}
      {/* Score circle | Skills panels | Section feedback cards */}
      <div className="space-y-4">
        {/* ATS Score circle area */}
        <div className="bg-[#100F1C] rounded-xl p-6 border border-[#2D2B4E] flex items-center gap-6">
          <Skeleton className="w-36 h-36 rounded-full flex-shrink-0" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <div className="flex gap-3 pt-1">
              <Skeleton className="h-8 w-28 rounded-full" />
              <Skeleton className="h-8 w-28 rounded-full" />
            </div>
          </div>
        </div>

        {/* Skills panel */}
        <div className="bg-[#100F1C] rounded-xl p-6 border border-[#2D2B4E]">
          <Skeleton className="h-5 w-32 mb-4" />
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              {[80, 70, 90, 65].map((w, i) => (
                <Skeleton key={i} className={`h-8 rounded-full w-${w === 80 ? '4/5' : w === 70 ? '3/4' : w === 90 ? 'full' : '2/3'}`} />
              ))}
            </div>
            <div className="space-y-2">
              {[75, 85, 60, 70].map((w, i) => (
                <Skeleton key={i} className="h-8 rounded-full" />
              ))}
            </div>
          </div>
        </div>

        {/* Section feedback cards */}
        {['Summary', 'Experience', 'Skills'].map((section) => (
          <div key={section} className="bg-[#100F1C] rounded-xl p-5 border border-[#2D2B4E] flex items-center justify-between">
            <Skeleton className="h-5 w-24" />
            <div className="flex items-center gap-4 flex-1 mx-6">
              <Skeleton className="h-2 flex-1 rounded-full" />
            </div>
            <Skeleton className="h-6 w-12 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default LoadingAnalysis;