import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react/ArrowLeft';
import { FileMagnifyingGlass } from '@phosphor-icons/react/FileMagnifyingGlass';
import { ArrowsClockwise } from '@phosphor-icons/react/ArrowsClockwise';
import { CircleNotch } from '@phosphor-icons/react/CircleNotch';
import { WarningCircle } from '@phosphor-icons/react/WarningCircle';
import { CheckCircle } from '@phosphor-icons/react/CheckCircle';
import { XCircle } from '@phosphor-icons/react/XCircle';
import { Warning } from '@phosphor-icons/react/Warning';
import { CaretDown } from '@phosphor-icons/react/CaretDown';
import { CaretUp } from '@phosphor-icons/react/CaretUp';
import toast from 'react-hot-toast';
import { getSessionByIdApi } from '../api/sessionApi';
import { atsAnalyzeSessionApi } from '../api/atsApi';

// ── Skeleton helpers ──────────────────────────────────────────────────────────

function Skeleton({ className }) {
  return <div className={`bg-inset rounded-xl animate-pulse ${className}`} />;
}

function PageSkeleton() {
  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-52" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
      <Skeleton className="h-40" />
      <Skeleton className="h-32" />
    </div>
  );
}

function AnalyzingSkeleton() {
  return (
    <div className="space-y-4 animate-fade-in">
      <div className="flex items-center gap-3 py-2">
        <CircleNotch size={18} className="animate-spin text-accent-700 dark:text-accent-400" />
        <span className="text-ink text-sm font-medium">
          Running ATS analysis with Gemini 2.5 Flash…
        </span>
      </div>
      <Skeleton className="h-52" />
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-40" />
        <Skeleton className="h-40" />
      </div>
      <Skeleton className="h-36" />
    </div>
  );
}

// ── Score ring ────────────────────────────────────────────────────────────────

function ScoreRing({ score }) {
  const [displayed, setDisplayed] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    const duration = 1000;
    const start = performance.now();

    const tick = (now) => {
      const elapsed = now - start;
      const t = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayed(Math.round(eased * score));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [score]);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;


  const color =
    score >= 75 ? 'var(--chart-earth)' :
    score >= 50 ? 'var(--chart-amber)' :
                  'var(--chart-rust)';

  const label =
    score >= 75 ? 'ATS Ready' :
    score >= 50 ? 'Needs Work' :
                  'High Risk';

  return (
    <div className="flex flex-col items-center gap-3">
      <svg width="144" height="144" viewBox="0 0 144 144">
        <circle cx="72" cy="72" r={radius} fill="none" stroke="rgb(var(--line))" strokeWidth="10" />
        <circle
          cx="72" cy="72" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (displayed / 100) * circumference}
          transform="rotate(-90 72 72)"
          style={{ transition: 'none' }}
        />
        <text x="72" y="67" textAnchor="middle" fill="rgb(var(--ink))" fontSize="28" fontWeight="700" fontFamily="Inter, sans-serif">
          {displayed}
        </text>
        <text x="72" y="86" textAnchor="middle" fill="rgb(var(--muted))" fontSize="11" fontFamily="Inter, sans-serif">
          / 100
        </text>
      </svg>
      <span className="text-sm font-semibold" style={{ color }}>{label}</span>
    </div>
  );
}

// ── Breakdown row ─────────────────────────────────────────────────────────────

function BreakdownRow({ label, score, max }) {
  const pct = Math.round((score / max) * 100);
  const color =
    pct >= 75 ? 'bg-earth-500' :
    pct >= 50 ? 'bg-yellow-500' :
                'bg-red-500';

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-sm">
        <span className="text-ink">{label}</span>
        <span className="text-muted font-medium tabular-nums">{score}/{max}</span>
      </div>
      <div className="h-2 bg-inset rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ── Issue badge ───────────────────────────────────────────────────────────────

const SEVERITY_CONFIG = {
  high:   { icon: XCircle,       cls: 'text-red-700 dark:text-red-400',    bg: 'bg-red-500/10 border-red-500/20',    label: 'High' },
  medium: { icon: Warning, cls: 'text-yellow-700 dark:text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20', label: 'Medium' },
  low:    { icon: WarningCircle,   cls: 'text-earth-700 dark:text-earth-400',   bg: 'bg-earth-500/10 border-earth-500/20',  label: 'Low' },
};

function IssueItem({ issue }) {
  const cfg = SEVERITY_CONFIG[issue.severity] ?? SEVERITY_CONFIG.low;
  const Icon = cfg.icon;

  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg border ${cfg.bg}`}>
      <Icon size={15} className={`${cfg.cls} mt-0.5 shrink-0`} />
      <div className="flex-1 min-w-0">
        <span className={`text-xs font-semibold uppercase tracking-wide ${cfg.cls}`}>
          {cfg.label}
        </span>
        <p className="text-sm text-ink mt-0.5">{issue.message}</p>
      </div>
    </div>
  );
}

// ── Collapsible keyword list ──────────────────────────────────────────────────

function KeywordList({ matched, missing }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-xs text-muted hover:text-ink transition-colors mb-2"
      >
        {open ? <CaretUp size={13} /> : <CaretDown size={13} />}
        {open ? 'Hide keywords' : 'Show matched / missing keywords'}
      </button>
      {open && (
        <div className="grid grid-cols-2 gap-3 animate-fade-in">
          <div>
            <p className="text-xs text-earth-700 dark:text-earth-400 font-medium mb-1.5">Matched ({matched.length})</p>
            <div className="flex flex-wrap gap-1.5">
              {matched.slice(0, 12).map((s) => (
                <span key={s} className="text-xs px-2 py-0.5 bg-earth-500/10 text-earth-700 dark:text-earth-300 rounded-md border border-earth-500/20">{s}</span>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs text-red-700 dark:text-red-400 font-medium mb-1.5">Missing ({missing.length})</p>
            <div className="flex flex-wrap gap-1.5">
              {missing.slice(0, 12).map((s) => (
                <span key={s} className="text-xs px-2 py-0.5 bg-red-500/10 text-red-700 dark:text-red-300 rounded-md border border-red-500/20">{s}</span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function ATSDetail() {
  const { id } = useParams();

  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getSessionByIdApi(id);
        setSession(res.data.session);
      } catch (err) {
        toast.error(err.message || 'Failed to load session');
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [id]);

  const handleAnalyze = async (force = false) => {
    setIsAnalyzing(true);
    try {
      const res = await atsAnalyzeSessionApi(id, force);
      setSession(res.data.session);
      if (res.data.cached) {
        toast('Showing cached ATS report', { icon: '⚡' });
      } else {
        toast.success('ATS analysis complete!');
      }
    } catch (err) {
      toast.error(err.message || 'ATS analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (isLoading) return <PageSkeleton />;

  if (!session) {
    return (
      <div className="text-center py-20">
        <WarningCircle size={40} className="mx-auto mb-4 text-muted" />
        <p className="text-muted">Session not found</p>
        <Link to="/ats" className="text-primary-700 dark:text-primary-400 text-sm mt-2 inline-block hover:underline">
          Back to ATS Optimizer
        </Link>
      </div>
    );
  }

  const isAnalyzed = session.atsScore !== null && session.atsScore !== undefined;
  const bd = session.atsBreakdown;

  return (
    <div className="animate-fade-in max-w-3xl mx-auto">
      {/* ── Header ── */}
      <div className="flex items-center gap-4 mb-6">
        <Link to="/ats" className="text-muted hover:text-ink transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-ink truncate">{session.resumeFileName}</h1>
          {(session.jobTitle || session.company) && (
            <p className="text-muted text-xs mt-0.5">
              {[session.jobTitle, session.company].filter(Boolean).join(' @ ')}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isAnalyzed && !isAnalyzing && (
            <button
              onClick={() => handleAnalyze(true)}
              className="flex items-center gap-1.5 text-xs text-muted hover:text-ink border border-line hover:border-line px-3 py-1.5 rounded-lg transition-colors"
            >
              <ArrowsClockwise size={13} />
              Re-analyze
            </button>
          )}
          {!isAnalyzed && !isAnalyzing && (
            <button
              onClick={() => handleAnalyze(false)}
              className="flex items-center gap-2 bg-accent-600 hover:bg-accent-500 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors"
            >
              <FileMagnifyingGlass size={15} />
              Run ATS Check
            </button>
          )}
        </div>
      </div>

      {/* ── Content ── */}
      {isAnalyzing ? (
        <AnalyzingSkeleton />
      ) : isAnalyzed ? (
        <div className="space-y-4 animate-fade-in">

          {/* Score overview */}
          <div className="bg-surface border border-line rounded-xl p-6 flex flex-col sm:flex-row items-center gap-8">
            <ScoreRing score={session.atsScore} />
            <div className="flex-1 space-y-3 w-full">
              {bd && Object.values(bd).map((cat) => (
                <BreakdownRow key={cat.label} label={cat.label} score={cat.score} max={cat.max} />
              ))}
            </div>
          </div>

          {/* Keyword detail */}
          {bd?.keywords && (
            <div className="bg-surface border border-line rounded-xl p-4">
              <KeywordList
                matched={bd.keywords.matchedSkills ?? []}
                missing={bd.keywords.missingSkills ?? []}
              />
            </div>
          )}

          {/* Issues */}
          {session.atsIssues?.length > 0 && (
            <div className="bg-surface border border-line rounded-xl p-4">
              <h2 className="text-sm font-semibold text-ink mb-3">Issues Found</h2>
              <div className="space-y-2">
                {session.atsIssues.map((issue, i) => (
                  <IssueItem key={i} issue={issue} />
                ))}
              </div>
            </div>
          )}

          {/* Suggestions */}
          {session.atsSuggestions?.length > 0 && (
            <div className="bg-surface border border-line rounded-xl p-4">
              <h2 className="text-sm font-semibold text-ink mb-3">Improvement Suggestions</h2>
              <ol className="space-y-2">
                {session.atsSuggestions.map((sug, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <span className="text-xs font-bold text-accent-700 dark:text-accent-400 mt-0.5 w-5 shrink-0">{i + 1}.</span>
                    <p className="text-sm text-ink">{sug}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Contact detail badges */}
          {bd?.contactInfo && (
            <div className="bg-surface border border-line rounded-xl p-4">
              <h2 className="text-sm font-semibold text-ink mb-3">Contact Info Detected</h2>
              <div className="flex flex-wrap gap-2">
                {['hasEmail', 'hasPhone', 'hasLinkedIn'].map((key) => {
                  const label = key === 'hasEmail' ? 'Email' : key === 'hasPhone' ? 'Phone' : 'LinkedIn';
                  const ok = bd.contactInfo[key];
                  return (
                    <span
                      key={key}
                      className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium border ${
                        ok
                          ? 'bg-earth-500/10 text-earth-700 dark:text-earth-400 border-earth-500/20'
                          : 'bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20'
                      }`}
                    >
                      {ok ? <CheckCircle size={12} /> : <XCircle size={12} />}
                      {label}
                    </span>
                  );
                })}
                {bd.length && (
                  <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium border bg-inset text-muted border-line">
                    {bd.length.wordCount} words — {bd.length.feedback}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* ── CTA ── */
        <div className="bg-accent-500/5 border border-accent-500/20 rounded-xl p-8 text-center">
          <div className="w-14 h-14 bg-accent-600/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <FileMagnifyingGlass size={26} className="text-accent-700 dark:text-accent-400" />
          </div>
          <h2 className="text-ink font-semibold mb-2">ATS Check Ready</h2>
          <p className="text-muted text-sm mb-6 max-w-sm mx-auto">
            Check if your resume will pass Applicant Tracking Systems. We scan for
            section headers, action verbs, quantified achievements, keyword coverage, and more.
          </p>
          <button
            onClick={() => handleAnalyze(false)}
            className="inline-flex items-center gap-2 bg-accent-600 hover:bg-accent-500 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors"
          >
            <FileMagnifyingGlass size={16} />
            Run ATS Check
          </button>
        </div>
      )}
    </div>
  );
}
