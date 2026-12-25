import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react/ArrowLeft';
import { Intersect } from '@phosphor-icons/react/Intersect';
import { ArrowsClockwise } from '@phosphor-icons/react/ArrowsClockwise';
import { FileText } from '@phosphor-icons/react/FileText';
import { BriefcaseMetal } from '@phosphor-icons/react/BriefcaseMetal';
import { Buildings } from '@phosphor-icons/react/Buildings';
import { Clock } from '@phosphor-icons/react/Clock';
import { WarningCircle } from '@phosphor-icons/react/WarningCircle';
import { CircleNotch } from '@phosphor-icons/react/CircleNotch';
import { Microphone } from '@phosphor-icons/react/Microphone';
import toast from 'react-hot-toast';
import { getSessionByIdApi } from '../api/sessionApi';
import { analyzeSessionApi } from '../api/matchApi';
import MatchScoreCard from '../components/MatchScoreCard';
import SkillsBreakdown from '../components/SkillsBreakdown';
import Recommendations from '../components/Recommendations';

// ── Status badge ─────────────────────────────────────────────────────────────

const STATUS = {
  draft:         { cls: 'bg-line text-ink',   label: 'Draft' },
  'in-progress': { cls: 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-400',  label: 'In Progress' },
  completed:     { cls: 'bg-earth-500/20 text-earth-700 dark:text-earth-400',    label: 'Completed' },
};

// ── Loading skeletons ─────────────────────────────────────────────────────────

function Skeleton({ className }) {
  return <div className={`bg-inset rounded-xl animate-pulse ${className}`} />;
}

function PageSkeleton() {
  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-24" />
      <Skeleton className="h-48" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-44" />
        <Skeleton className="h-44" />
      </div>
      <Skeleton className="h-36" />
    </div>
  );
}

function AnalysisSkeleton() {
  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center gap-3 py-2">
        <CircleNotch size={18} className="animate-spin text-primary-700 dark:text-primary-400" />
        <span className="text-ink text-sm font-medium">
          Analyzing your fit with Gemini 2.5 Flash…
        </span>
      </div>
      <Skeleton className="h-48" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-44" />
        <Skeleton className="h-44" />
      </div>
      <Skeleton className="h-36" />
    </div>
  );
}

// ── InfoRow helper ─────────────────────────────────────────────────────────────

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null;
  return (
    <div className="flex items-center gap-3 text-sm">
      <Icon size={15} className="text-muted shrink-0" />
      <span className="text-muted">{label}:</span>
      <span className="text-ink font-medium">{value}</span>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function SessionDetail() {
  const { id } = useParams();

  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Fetch session on mount
  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getSessionByIdApi(id);
        setSession(res.data.session);
      } catch (err) {
        toast.error(err.message || 'Failed to load session');
      } finally {
        setIsLoading(false);
      }
    };
    fetch();
  }, [id]);

  const handleAnalyze = async (force = false) => {
    setIsAnalyzing(true);
    try {
      const res = await analyzeSessionApi(id, force);
      setSession(res.data.session);
      if (res.data.cached) {
        toast('Showing cached analysis', { icon: '⚡' });
      } else {
        toast.success('Analysis complete!');
      }
    } catch (err) {
      toast.error(err.message || 'Analysis failed — check your GEMINI_API_KEY');
    } finally {
      setIsAnalyzing(false);
    }
  };

  // ── Render states ──────────────────────────────────────────────────────────

  if (isLoading) return <PageSkeleton />;

  if (!session) {
    return (
      <div className="text-center py-20">
        <WarningCircle size={40} className="mx-auto mb-4 text-muted" />
        <p className="text-muted">Session not found</p>
        <Link to="/sessions" className="text-primary-700 dark:text-primary-400 text-sm mt-2 inline-block hover:underline">
          Back to sessions
        </Link>
      </div>
    );
  }

  const status = STATUS[session.status] ?? STATUS.draft;
  const isAnalyzed = session.matchScore !== null;

  return (
    <div className="animate-fade-in max-w-3xl mx-auto">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <Link to="/sessions" className="text-muted hover:text-ink transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-ink truncate">{session.resumeFileName}</h1>
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium shrink-0 ${status.cls}`}>
              {status.label}
            </span>
          </div>
          <div className="flex items-center gap-1 text-muted text-xs mt-1">
            <Clock size={11} />
            {new Date(session.createdAt).toLocaleString()}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
          {isAnalyzed && !isAnalyzing && (
            <button
              onClick={() => handleAnalyze(true)}
              title="Re-analyze"
              className="flex items-center gap-1.5 text-xs text-muted hover:text-ink border border-line hover:border-line px-3 py-1.5 rounded-lg transition-colors"
            >
              <ArrowsClockwise size={13} />
              Re-analyze
            </button>
          )}
          {!isAnalyzed && !isAnalyzing && (
            <button
              onClick={() => handleAnalyze(false)}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
            >
              <Intersect size={15} />
              Analyze Match
            </button>
          )}
          <Link
            to={`/sessions/${id}/interview`}
            className="flex items-center gap-2 bg-accent-600 hover:bg-accent-500 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
          >
            <Microphone size={15} />
            Practice Interview
          </Link>
        </div>
      </div>

      {/* ── Session meta ── */}
      {(session.jobTitle || session.company) && (
        <div className="bg-surface border border-line rounded-xl p-4 mb-4 space-y-2">
          <InfoRow icon={BriefcaseMetal} label="Role"    value={session.jobTitle} />
          <InfoRow icon={Buildings} label="Company" value={session.company} />
        </div>
      )}

      {/* ── Analysis section ── */}
      {isAnalyzing ? (
        <AnalysisSkeleton />
      ) : isAnalyzed ? (
        <div className="space-y-4 animate-fade-in">
          <MatchScoreCard score={session.matchScore} />
          <SkillsBreakdown
            matchedSkills={session.matchedSkills}
            missingSkills={session.missingSkills}
          />
          <Recommendations recommendations={session.recommendations} />
        </div>
      ) : (
        /* ── Not yet analyzed — CTA ── */
        <div className="bg-primary-500/5 border border-primary-500/20 rounded-xl p-8 text-center mb-4">
          <div className="w-14 h-14 bg-primary-600/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Intersect size={26} className="text-primary-700 dark:text-primary-400" />
          </div>
          <h2 className="text-ink font-semibold mb-2">Ready to analyze</h2>
          <p className="text-muted text-sm mb-6 max-w-sm mx-auto">
            Gemini will extract skills from your resume, compare them against
            the job description, and generate a personalized improvement plan.
          </p>
          <button
            onClick={() => handleAnalyze(false)}
            className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors"
          >
            <Intersect size={16} />
            Analyze Match
          </button>
        </div>
      )}

      {/* ── Collapsible raw text (always available) ── */}
      <details className="mt-4 group">
        <summary className="flex items-center gap-2 text-xs text-muted hover:text-ink cursor-pointer select-none py-2 transition-colors">
          <FileText size={13} />
          View extracted resume text
        </summary>
        <pre className="mt-2 p-4 bg-surface border border-line rounded-xl text-muted text-xs leading-relaxed whitespace-pre-wrap font-mono max-h-56 overflow-y-auto">
          {session.resumeText}
        </pre>
      </details>
    </div>
  );
}
