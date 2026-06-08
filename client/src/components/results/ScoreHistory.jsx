/**
 * ScoreHistory.jsx
 *
 * Recharts LineChart showing ATS score improvement across resume versions.
 * Fetches from GET /api/v1/resume/history/scores?jobTitle=...
 *
 * States:
 *   loading   — fetching data, shows skeleton
 *   1 point   — not enough data, shows encouragement message
 *   2+ points — renders the line chart
 *
 * Props:
 *   jobTitle — string: the job title to fetch history for
 */

import { useState, useEffect } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import api from '../../services/api.js';
import Skeleton from '../ui/Skeleton.jsx';

/**
 * Returns the score color for chart dots and tooltips.
 */
const getScoreColor = (score) => {
  if (score >= 80) return '#22C55E';
  if (score >= 50) return '#F59E0B';
  return '#EF4444';
};

/**
 * Formats an ISO date string to a short date.
 * e.g. "2025-01-15T10:30:00Z" → "Jan 15"
 */
const formatShortDate = (dateString) => {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
  });
};

// ─── Custom Tooltip ────────────────────────────────────────────────────────────

/**
 * Styled tooltip shown when hovering over a data point.
 * Shows version label, score, and date.
 */
const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.[0]) return null;

  const { versionLabel, atsScore, createdAt } = payload[0].payload;
  const color = getScoreColor(atsScore);

  return (
    <div className="bg-[#252340] border border-[#2D2B4E] rounded-xl p-3 shadow-lg">
      <p className="text-xs text-[#6B7280] mb-1">{versionLabel}</p>
      <p className="text-2xl font-bold" style={{ color }}>{atsScore}</p>
      <p className="text-xs text-[#9CA3AF] mt-1">{formatShortDate(createdAt)}</p>
    </div>
  );
};

// ─── Custom Dot ───────────────────────────────────────────────────────────────

/**
 * Color-coded dots on the line — emerald for 80+, amber for 50-79, red below 50.
 * The dot function receives the calculated screen coordinates and the data payload.
 */
const renderCustomDot = (props) => {
  const { cx, cy, payload } = props;
  const color = getScoreColor(payload.atsScore);
  return (
    <circle
      key={`dot-${payload.versionLabel}`}
      cx={cx}
      cy={cy}
      r={6}
      fill={color}
      stroke="#06050E"
      strokeWidth={2}
    />
  );
};

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * @param {{ jobTitle: string }} props
 */
const ScoreHistory = ({ jobTitle }) => {
  const [scoreData, setScoreData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Don't fetch if no job title
    if (!jobTitle || jobTitle === 'General') {
        // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }

    const fetchHistory = async () => {
      try {
        const response = await api.get(
          `/resume/history/scores?jobTitle=${encodeURIComponent(jobTitle)}`
        );
        setScoreData(response.data.data.scoreHistory);
      } catch (err) {
        // Non-critical: score history is a nice-to-have feature, not essential
        console.error('[ScoreHistory] Failed to fetch:', err.message);
        setError('Could not load score history.');
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [jobTitle]);

  // ── Loading state ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-6">
        <Skeleton className="h-5 w-36 mb-5" />
        <Skeleton className="h-[160px] w-full rounded-xl" />
      </div>
    );
  }

  // ── Error or no job title ─────────────────────────────────────────────────
  if (error || !jobTitle || jobTitle === 'General') return null;

  // ── Not enough data (1 or 0 points) ──────────────────────────────────────
  if (scoreData.length < 2) {
    return (
      <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-6">
        <div className="flex items-center gap-2 mb-3">
          <TrendingUp size={16} className="text-[#8B5CF6]" />
          <h2 className="text-base font-semibold text-[#FAFAFA]">Score Progress</h2>
        </div>
        <div className="flex flex-col items-center py-6 text-center">
          {/* Empty state illustration */}
          <div className="w-12 h-12 rounded-full bg-[#8B5CF6]/10 flex items-center justify-center mb-3">
            <TrendingUp size={22} className="text-[#8B5CF6]" />
          </div>
          <p className="text-sm font-medium text-[#FAFAFA] mb-1">Track your improvement</p>
          <p className="text-xs text-[#9CA3AF] max-w-xs">
            Upload an updated resume version for <span className="text-[#A78BFA]">{jobTitle}</span> to
            see your score trend over time.
          </p>
        </div>
      </div>
    );
  }

  // ── Chart (2+ data points) ────────────────────────────────────────────────
  return (
    <div className="bg-[#100F1C] rounded-2xl border border-[#2D2B4E] p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <TrendingUp size={16} className="text-[#8B5CF6]" />
          <h2 className="text-base font-semibold text-[#FAFAFA]">Score Progress</h2>
        </div>
        <span className="text-xs text-[#6B7280]">{scoreData.length} versions</span>
      </div>

      {/* Recharts LineChart inside ResponsiveContainer */}
      {/* ResponsiveContainer makes the chart fill parent width responsively */}
      <ResponsiveContainer width="100%" height={180}>
        <LineChart
          data={scoreData}
          // Margin leaves space for axis labels so they don't clip
          margin={{ top: 8, right: 8, bottom: 0, left: -20 }}
        >
          {/* Grid lines — subtle violet tint to match design */}
          <CartesianGrid
            stroke="#1E1C36"
            strokeDasharray="3 3"
            vertical={false}
          />

          {/* X axis: version labels (v1, v2, etc.) */}
          <XAxis
            dataKey="versionLabel"
            tick={{ fill: '#6B7280', fontSize: 11, fontFamily: 'Outfit' }}
            axisLine={{ stroke: '#2D2B4E' }}
            tickLine={false}
          />

          {/* Y axis: score 0-100 */}
          <YAxis
            domain={[0, 100]}
            tick={{ fill: '#6B7280', fontSize: 11, fontFamily: 'Outfit' }}
            axisLine={false}
            tickLine={false}
            tickCount={6}
          />

          {/* Custom styled tooltip */}
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ stroke: '#8B5CF6', strokeWidth: 1, strokeDasharray: '4 2' }}
          />

          {/* The line itself — violet color */}
          <Line
            type="monotone"
            dataKey="atsScore"
            stroke="#8B5CF6"
            strokeWidth={2.5}
            dot={renderCustomDot}
            // activeDot shows on hover — slightly larger, with glow effect
            activeDot={{ r: 8, fill: '#A78BFA', stroke: '#06050E', strokeWidth: 2 }}
            // Animate the line drawing on first render
            isAnimationActive={true}
            animationDuration={1200}
            animationEasing="ease-out"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ScoreHistory;
