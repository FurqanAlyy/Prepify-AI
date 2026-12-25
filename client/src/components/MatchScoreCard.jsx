import { useEffect, useState } from 'react';

const SIZE = 160;
const STROKE = 12;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const CENTER = SIZE / 2;

/** Score → Tailwind-compatible hex color */
const scoreColor = (score) => {
  if (score >= 75) return 'var(--chart-earth)'; // earth-500
  if (score >= 50) return 'var(--chart-amber)'; // yellow-500
  return 'var(--chart-rust)';                  // red-500
};

const scoreLabel = (score) => {
  if (score >= 75) return 'Strong Match';
  if (score >= 50) return 'Moderate Match';
  return 'Weak Match';
};

const scoreSubtext = (score) => {
  if (score >= 75) return 'Your profile is a great fit for this role.';
  if (score >= 50) return 'You meet the core requirements — a few gaps to address.';
  return 'Significant skill gaps detected — review recommendations below.';
};

/**
 * Circular SVG progress ring showing the resume-JD match score.
 * Animates from 0 to `score` on mount.
 *
 * @param {{ score: number }} props
 */
export default function MatchScoreCard({ score }) {
  const [displayed, setDisplayed] = useState(0);

  // Animate score counter on mount
  useEffect(() => {
    let frame;
    const start = performance.now();
    const duration = 900;

    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(eased * score));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score]);

  const color = scoreColor(score);
  const offset = CIRCUMFERENCE - (displayed / 100) * CIRCUMFERENCE;

  return (
    <div className="bg-surface border border-line rounded-xl p-6">
      <h3 className="text-ink font-semibold mb-5">Match Score</h3>

      <div className="flex items-center gap-8 flex-wrap">
        {/* SVG ring */}
        <div className="relative shrink-0" style={{ width: SIZE, height: SIZE }}>
          <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
            {/* Track */}
            <circle
              cx={CENTER} cy={CENTER} r={RADIUS}
              fill="none"
              stroke="rgb(var(--line))"
              strokeWidth={STROKE}
            />
            {/* Progress arc */}
            <circle
              cx={CENTER} cy={CENTER} r={RADIUS}
              fill="none"
              stroke={color}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={offset}
              transform={`rotate(-90 ${CENTER} ${CENTER})`}
              style={{ transition: 'stroke-dashoffset 0.05s linear, stroke 0.4s ease' }}
            />
          </svg>
          {/* Center label */}
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-4xl font-bold text-ink leading-none">{displayed}</span>
            <span className="text-xs text-muted mt-1">/ 100</span>
          </div>
        </div>

        {/* Text info */}
        <div className="flex-1 min-w-0">
          <p className="text-xl font-bold mb-1" style={{ color }}>
            {scoreLabel(score)}
          </p>
          <p className="text-muted text-sm leading-relaxed">
            {scoreSubtext(score)}
          </p>
          {/* Color bar legend */}
          <div className="flex items-center gap-4 mt-4 text-xs text-muted">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500 inline-block" /> &lt;50 Weak
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-yellow-500 inline-block" /> 50–74 Moderate
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-earth-500 inline-block" /> 75+ Strong
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
