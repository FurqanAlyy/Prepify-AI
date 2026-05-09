import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, Sparkles, RefreshCw, FileText,
  Briefcase, Building2, Clock, AlertCircle, Loader2, Mic,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getSessionByIdApi } from '../api/sessionApi';
import { analyzeSessionApi } from '../api/matchApi';
import MatchScoreCard from '../components/MatchScoreCard';
import SkillsBreakdown from '../components/SkillsBreakdown';
import Recommendations from '../components/Recommendations';

// ── Status badge ─────────────────────────────────────────────────────────────

const STATUS = {
  draft:         { cls: 'bg-neutral-700 text-neutral-300',   label: 'Draft' },
  'in-progress': { cls: 'bg-yellow-500/20 text-yellow-400',  label: 'In Progress' },
  completed:     { cls: 'bg-green-500/20 text-green-400',    label: 'Completed' },
};

// ── Loading skeletons ─────────────────────────────────────────────────────────

function Skeleton({ className }) {
  return <div className={`bg-neutral-800 rounded-xl animate-pulse ${className}`} />;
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
        <Loader2 size={18} className="animate-spin text-primary-400" />
        <span className="text-neutral-300 text-sm font-medium">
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
      <Icon size={15} className="text-neutral-500 shrink-0" />
      <span className="text-neutral-400">{label}:</span>
      <span className="text-neutral-200 font-medium">{value}</span>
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
        <AlertCircle size={40} className="mx-auto mb-4 text-neutral-600" />
        <p className="text-neutral-400">Session not found</p>
        <Link to="/sessions" className="text-primary-400 text-sm mt-2 inline-block hover:underline">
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
      <div className="flex items-center gap-4 mb-6">
        <Link to="/sessions" className="text-neutral-400 hover:text-neutral-200 transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold text-white truncate">{session.resumeFileName}</h1>
            <span className={`text-xs px-2.5 py-1 rounded-full font-medium shrink-0 ${status.cls}`}>
              {status.label}
            </span>
          </div>
          <div className="flex items-center gap-1 text-neutral-500 text-xs mt-1">
            <Clock size={11} />
            {new Date(session.createdAt).toLocaleString()}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {isAnalyzed && !isAnalyzing && (
            <button
              onClick={() => handleAnalyze(true)}
              title="Re-analyze"
              className="flex items-center gap-1.5 text-xs text-neutral-400 hover:text-neutral-200 border border-neutral-700 hover:border-neutral-600 px-3 py-1.5 rounded-lg transition-colors"
            >
              <RefreshCw size={13} />
              Re-analyze
            </button>
          )}
          {!isAnalyzed && !isAnalyzing && (
            <button
              onClick={() => handleAnalyze(false)}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
            >
              <Sparkles size={15} />
              Analyze Match
            </button>
          )}
          <Link
            to={`/sessions/${id}/interview`}
            className="flex items-center gap-2 bg-accent-600 hover:bg-accent-500 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
          >
            <Mic size={15} />
            Practice Interview
          </Link>
        </div>
      </div>

      {/* ── Session meta ── */}
      {(session.jobTitle || session.company) && (
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 mb-4 space-y-2">
          <InfoRow icon={Briefcase} label="Role"    value={session.jobTitle} />
          <InfoRow icon={Building2} label="Company" value={session.company} />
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
            <Sparkles size={26} className="text-primary-400" />
          </div>
          <h2 className="text-white font-semibold mb-2">Ready to analyze</h2>
          <p className="text-neutral-400 text-sm mb-6 max-w-sm mx-auto">
            Gemini 2.5 Flash will extract skills from your resume, compare them against
            the job description, and generate a personalized improvement plan.
          </p>
          <button
            onClick={() => handleAnalyze(false)}
            className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors"
          >
            <Sparkles size={16} />
            Analyze Match
          </button>
        </div>
      )}

      {/* ── Collapsible raw text (always available) ── */}
      <details className="mt-4 group">
        <summary className="flex items-center gap-2 text-xs text-neutral-500 hover:text-neutral-300 cursor-pointer select-none py-2 transition-colors">
          <FileText size={13} />
          View extracted resume text
        </summary>
        <pre className="mt-2 p-4 bg-neutral-900 border border-neutral-800 rounded-xl text-neutral-500 text-xs leading-relaxed whitespace-pre-wrap font-mono max-h-56 overflow-y-auto">
          {session.resumeText}
        </pre>
      </details>
    </div>
  );
}
