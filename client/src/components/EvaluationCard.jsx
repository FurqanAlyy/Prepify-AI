import { NotePencil } from '@phosphor-icons/react/NotePencil';
import { TrendUp } from '@phosphor-icons/react/TrendUp';
const scoreColor = (score) => {
  if (score >= 8) return { bar: 'bg-earth-500',  text: 'text-earth-700 dark:text-earth-400' };
  if (score >= 5) return { bar: 'bg-yellow-500', text: 'text-yellow-700 dark:text-yellow-400' };
  return           { bar: 'bg-red-500',    text: 'text-red-700 dark:text-red-400' };
};

function ScoreBar({ label, score }) {
  const { bar, text } = scoreColor(score);
  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-xs text-muted">{label}</span>
        <span className={`text-xs font-semibold ${text}`}>{score}/10</span>
      </div>
      <div className="h-1.5 bg-inset rounded-full overflow-hidden">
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

  const { text } = scoreColor(evaluation.overall);

  return (
    <div className="bg-surface border border-line rounded-xl p-5 mt-4 animate-fade-in">
      {/* Overall score */}
      <div className="flex items-center gap-4 mb-5">
        <div className="relative w-14 h-14 shrink-0">
          <svg viewBox="0 0 56 56" className="w-full h-full -rotate-90">
            <circle cx="28" cy="28" r="22" fill="none" stroke="rgb(var(--line))" strokeWidth="6" />
            <circle
              cx="28" cy="28" r="22" fill="none"
              stroke={evaluation.overall >= 8 ? 'var(--chart-earth)' : evaluation.overall >= 5 ? 'var(--chart-amber)' : 'var(--chart-rust)'}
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
          <p className="text-ink font-semibold">AI Evaluation</p>
          <p className="text-muted text-xs mt-0.5">Overall score {evaluation.overall}/10</p>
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
        <div className="bg-inset/60 rounded-lg p-3.5 mb-4">
          <p className="text-ink text-sm leading-relaxed">{evaluation.feedback}</p>
        </div>
      )}

      {/* Improvement suggestions */}
      {evaluation.improvementSuggestions?.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-2.5">
            <NotePencil size={13} className="text-yellow-700 dark:text-yellow-400" />
            <span className="text-xs font-medium text-ink">How to improve</span>
          </div>
          <ul className="space-y-2">
            {evaluation.improvementSuggestions.map((s, i) => (
              <li key={i} className="flex items-start gap-2.5 text-xs text-muted">
                <TrendUp size={12} className="text-yellow-700 dark:text-yellow-400 mt-0.5 shrink-0" />
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
