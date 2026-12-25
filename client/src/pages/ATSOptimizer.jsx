import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileMagnifyingGlass } from '@phosphor-icons/react/FileMagnifyingGlass';
import { Plus } from '@phosphor-icons/react/Plus';
import { CaretRight } from '@phosphor-icons/react/CaretRight';
import { FileText } from '@phosphor-icons/react/FileText';
import { Clock } from '@phosphor-icons/react/Clock';
import { WarningCircle } from '@phosphor-icons/react/WarningCircle';
import { CheckCircle } from '@phosphor-icons/react/CheckCircle';
import toast from 'react-hot-toast';
import { getAllSessions } from '../api/sessionApi';

function ScoreBadge({ score }) {
  if (score === null) {
    return (
      <span className="text-xs text-muted font-medium shrink-0">Not analyzed</span>
    );
  }
  const color =
    score >= 75 ? 'text-earth-700 dark:text-earth-400' :
    score >= 50 ? 'text-yellow-700 dark:text-yellow-400' :
                  'text-red-700 dark:text-red-400';
  return (
    <span className={`text-sm font-semibold shrink-0 ${color}`}>{score}/100</span>
  );
}

export default function ATSOptimizer() {
  const [sessions, setSessions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const sessions = await getAllSessions();
        setSessions(sessions);
      } catch (err) {
        toast.error(err.message || 'Failed to load sessions');
      } finally {
        setIsLoading(false);
      }
    };
    fetch();
  }, []);

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-ink">ATS Optimizer</h1>
        <p className="text-muted mt-1 text-sm">
          Select a session to analyze your resume against ATS standards
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-surface border border-line rounded-xl animate-pulse" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-20">
          <WarningCircle size={40} className="mx-auto mb-4 text-muted opacity-50" />
          <p className="text-muted font-medium">No sessions yet</p>
          <p className="text-muted text-sm mt-1">Create a session first to analyze your resume</p>
          <Link
            to="/sessions/new"
            className="inline-flex items-center gap-2 mt-6 bg-primary-600 hover:bg-primary-500 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition-colors"
          >
            <Plus size={15} /> New Session
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => (
            <Link
              key={s._id}
              to={`/ats/${s._id}`}
              className="flex items-center gap-4 p-5 bg-surface border border-line rounded-xl hover:border-line transition-colors group"
            >
              <div className="w-10 h-10 bg-accent-500/10 rounded-lg flex items-center justify-center shrink-0">
                {s.atsScore !== null && s.atsScore !== undefined ? (
                  <CheckCircle size={18} className="text-earth-700 dark:text-earth-400" />
                ) : (
                  <FileMagnifyingGlass size={18} className="text-accent-700 dark:text-accent-400" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink truncate">{s.resumeFileName}</p>
                <div className="flex items-center gap-3 mt-1 text-xs text-muted">
                  {(s.jobTitle || s.company) && (
                    <span className="flex items-center gap-1 truncate">
                      <FileText size={11} />
                      {[s.jobTitle, s.company].filter(Boolean).join(' @ ')}
                    </span>
                  )}
                  <span className="flex items-center gap-1 shrink-0">
                    <Clock size={11} />
                    {new Date(s.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <ScoreBadge score={s.atsScore ?? null} />

              <CaretRight
                size={16}
                className="text-muted group-hover:text-muted transition-colors shrink-0"
              />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
