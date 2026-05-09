import { Lightbulb, TrendingUp } from 'lucide-react';

const scoreColor = (score) => {
  if (score >= 8) return { bar: 'bg-green-500',  text: 'text-green-400' };
  if (score >= 5) return { bar: 'bg-yellow-500', text: 'text-yellow-400' };
  return           { bar: 'bg-red-500',    text: 'text-red-400' };
};

function ScoreBar({ label, score }) {
  const { bar, text } = scoreColor(score);
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-neutral-400">{label}</span>
        <span className={`text-xs font-semibold ${text}`}>{score}/10</span>
      </div>
      <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
        <div
          className={`h-full ${bar} rounded-full transition-all duration-700`}
          style={{ width: `${score * 10}%` }}
        />
      </div>
    </div>
  );
}

/**
 * Displays Gemini's evaluation of a submitted answer.
 *
 * @param {{ evaluation: object }} props
 */
export default function EvaluationCard({ evaluation }) {
  if (!evaluation?.overall) return null;

  const { bar, text } = scoreColor(evaluation.overall);

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5 mt-4 animate-fade-in">
      {/* Overall score */}
      <div className="flex items-center gap-4 mb-5">
        <div className="relative w-14 h-14 shrink-0">
          <svg viewBox="0 0 56 56" className="w-full h-full -rotate-90">
            <circle cx="28" cy="28" r="22" fill="none" stroke="#1e293b" strokeWidth="6" />
            <circle
              cx="28" cy="28" r="22" fill="none"
              stroke={evaluation.overall >= 8 ? '#22c55e' : evaluation.overall >= 5 ? '#eab308' : '#ef4444'}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={138.2}
              strokeDashoffset={138.2 - (evaluation.overall / 10) * 138.2}
              style={{ transition: 'stroke-dashoffset 0.8s ease' }}
            />
          </svg>
          <span className={`absolute inset-0 flex items-center justify-center text-sm font-bold ${text}`}>
            {evaluation.overall}
          </span>
        </div>
        <div>
          <p className="text-white font-semibold">AI Evaluation</p>
          <p className="text-neutral-400 text-xs mt-0.5">Overall score {evaluation.overall}/10</p>
        </div>
      </div>

      {/* Dimension bars */}
      <div className="space-y-2.5 mb-5">
        <ScoreBar label="Clarity"   score={evaluation.clarity} />
        <ScoreBar label="Relevance" score={evaluation.relevance} />
        <ScoreBar label="Depth"     score={evaluation.depth} />
      </div>

      {/* Feedback */}
      {evaluation.feedback && (
        <div className="bg-neutral-800/60 rounded-lg p-3.5 mb-4">
          <p className="text-neutral-300 text-sm leading-relaxed">{evaluation.feedback}</p>
        </div>
      )}

      {/* Improvement suggestions */}
      {evaluation.improvementSuggestions?.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-2.5">
            <Lightbulb size={13} className="text-yellow-400" />
            <span className="text-xs font-medium text-neutral-300">How to improve</span>
          </div>
          <ul className="space-y-2">
            {evaluation.improvementSuggestions.map((s, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs text-neutral-400">
                <TrendingUp size={12} className="text-yellow-400 mt-0.5 shrink-0" />
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
