import { NotePencil } from '@phosphor-icons/react/NotePencil';
/**
 * Bulleted recommendation list with lightbulb icons.
 *
 * @param {{ recommendations: string[] }} props
 */
export default function Recommendations({ recommendations }) {
  if (!recommendations?.length) return null;

  return (
    <div className="bg-surface border border-line rounded-xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <NotePencil size={16} className="text-yellow-700 dark:text-yellow-400" />
        <h3 className="text-ink font-semibold text-sm">
          Recommendations
          <span className="ml-2 text-muted text-xs font-normal">
            AI-generated action plan
          </span>
        </h3>
      </div>

      <ul className="space-y-3">
        {recommendations.map((rec, i) => (
          <li key={i} className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center shrink-0 mt-0.5">
              <NotePencil size={10} className="text-yellow-700 dark:text-yellow-400" />
            </div>
            <p className="text-ink text-sm leading-relaxed">{rec}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
