import { CheckCircle2, XCircle } from 'lucide-react';

function SkillChip({ label, variant }) {
  const styles =
    variant === 'matched'
      ? 'bg-green-500/10 text-green-400 border-green-500/20'
      : 'bg-red-500/10 text-red-400 border-red-500/20';

  const Icon = variant === 'matched' ? CheckCircle2 : XCircle;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${styles}`}>
      <Icon size={12} className="shrink-0" />
      {label}
    </span>
  );
}

/**
 * Two-column layout showing matched skills (green) and missing skills (red).
 *
 * @param {{ matchedSkills: string[], missingSkills: string[] }} props
 */
export default function SkillsBreakdown({ matchedSkills, missingSkills }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Matched */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <CheckCircle2 size={16} className="text-green-400" />
          <h3 className="text-white font-semibold text-sm">
            Matched Skills
            <span className="ml-2 text-green-400 text-xs font-normal">({matchedSkills.length})</span>
          </h3>
        </div>

        {matchedSkills.length === 0 ? (
          <p className="text-neutral-500 text-xs">No skills matched</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {matchedSkills.map((skill) => (
              <SkillChip key={skill} label={skill} variant="matched" />
            ))}
          </div>
        )}
      </div>

      {/* Missing */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <XCircle size={16} className="text-red-400" />
          <h3 className="text-white font-semibold text-sm">
            Missing Skills
            <span className="ml-2 text-red-400 text-xs font-normal">({missingSkills.length})</span>
          </h3>
        </div>

        {missingSkills.length === 0 ? (
          <p className="text-neutral-500 text-xs">No missing skills — great coverage!</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {missingSkills.map((skill) => (
              <SkillChip key={skill} label={skill} variant="missing" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
