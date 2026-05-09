import { Lightbulb } from 'lucide-react';

/**
 * Bulleted recommendation list with lightbulb icons.
 *
 * @param {{ recommendations: string[] }} props
 */
export default function Recommendations({ recommendations }) {
  if (!recommendations?.length) return null;

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <Lightbulb size={16} className="text-yellow-400" />
        <h3 className="text-white font-semibold text-sm">
          Recommendations
          <span className="ml-2 text-neutral-500 text-xs font-normal">
            AI-generated action plan
          </span>
        </h3>
      </div>

      <ul className="space-y-3">
        {recommendations.map((rec, i) => (
          <li key={i} className="flex items-start gap-3">
            <div className="w-5 h-5 rounded-full bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center shrink-0 mt-0.5">
              <Lightbulb size={10} className="text-yellow-400" />
            </div>
            <p className="text-neutral-300 text-sm leading-relaxed">{rec}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
