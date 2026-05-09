import { CheckCircle2 } from 'lucide-react';

const CATEGORY_STYLES = {
  behavioral:  { cls: 'bg-blue-500/10 text-blue-400 border-blue-500/20',   label: 'Behavioral' },
  technical:   { cls: 'bg-purple-500/10 text-purple-400 border-purple-500/20', label: 'Technical' },
  situational: { cls: 'bg-orange-500/10 text-orange-400 border-orange-500/20', label: 'Situational' },
};

const DIFFICULTY_STYLES = {
  easy:   { cls: 'bg-green-500/10 text-green-400 border-green-500/20',   label: 'Easy' },
  medium: { cls: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20', label: 'Medium' },
  hard:   { cls: 'bg-red-500/10 text-red-400 border-red-500/20',          label: 'Hard' },
};

/**
 * Displays one interview question with category, difficulty, and status badges.
 *
 * @param {{ question: object, index: number, total: number }} props
 */
export default function QuestionCard({ question, index, total }) {
  const cat  = CATEGORY_STYLES[question.category]  ?? CATEGORY_STYLES.behavioral;
  const diff = DIFFICULTY_STYLES[question.difficulty] ?? DIFFICULTY_STYLES.medium;
  const answered = !!question.userAnswer;

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-6">
      {/* Header row */}
      <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
        <div className="flex items-center gap-2">
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium border ${cat.cls}`}>
            {cat.label}
          </span>
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium border ${diff.cls}`}>
            {diff.label}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {answered && (
            <span className="flex items-center gap-1 text-xs text-green-400">
              <CheckCircle2 size={13} /> Answered
            </span>
          )}
          <span className="text-xs text-neutral-500">
            Q{index + 1} of {total}
          </span>
        </div>
      </div>

      {/* Question text */}
      <p className="text-white text-base leading-relaxed font-medium">
        {question.questionText}
      </p>

      {/* Expected topics (subtle hint) */}
      {question.expectedTopics?.length > 0 && (
        <div className="mt-4 pt-4 border-t border-neutral-800">
          <p className="text-xs text-neutral-600">
            Topics: {question.expectedTopics.join(' · ')}
          </p>
        </div>
      )}
    </div>
  );
}
