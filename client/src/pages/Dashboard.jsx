import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';
import { FileText } from '@phosphor-icons/react/FileText';
import { Microphone } from '@phosphor-icons/react/Microphone';
import { BookOpenText } from '@phosphor-icons/react/BookOpenText';
import { TrendUp } from '@phosphor-icons/react/TrendUp';
import { ArrowRight } from '@phosphor-icons/react/ArrowRight';
import { CalendarCheck } from '@phosphor-icons/react/CalendarCheck';
import { Target } from '@phosphor-icons/react/Target';
import { WarningCircle } from '@phosphor-icons/react/WarningCircle';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { getOverviewApi, getTrendsApi, getTopicMasteryApi, getWeakAreasApi } from '../api/analyticsApi';
import { getSessionsApi } from '../api/sessionApi';

// ── Helpers ───────────────────────────────────────────────────────────────────

const PERIODS = [
  { label: '7d',  value: '7d' },
  { label: '30d', value: '30d' },
  { label: 'All', value: 'all' },
];

function Skeleton({ className }) {
  return <div className={`bg-inset rounded-xl animate-pulse ${className}`} />;
}

function StatCard({ label, value, icon: Icon, iconColor, iconBg, suffix = '' }) {
  return (
    <div className="bg-surface border border-line rounded-xl p-5">
      <div className={`w-9 h-9 ${iconBg} rounded-lg flex items-center justify-center mb-3`}>
        <Icon size={18} className={iconColor} />
      </div>
      <div className="text-2xl font-bold text-ink mb-1">
        {value != null
          ? <>{value}<span className="text-lg text-muted">{suffix}</span></>
          : <span className="text-muted">—</span>}
      </div>
      <div className="text-muted text-sm">{label}</div>
    </div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-inset border border-line rounded-lg px-3 py-2 text-xs shadow-lg">
      <p className="text-muted mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.color }} className="font-medium">
          {p.name}: {p.value ?? '—'}
        </p>
      ))}
    </div>
  );
}

function ScoreBadge({ score }) {
  if (score == null) return <span className="text-xs text-muted shrink-0">Not scored</span>;
  const color = score >= 75 ? 'text-earth-700 dark:text-earth-400' : score >= 50 ? 'text-yellow-700 dark:text-yellow-400' : 'text-red-700 dark:text-red-400';
  return <span className={`text-sm font-semibold shrink-0 ${color}`}>{Math.round(score)}%</span>;
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const user = useAuthStore((s) => s.user);

  const [period, setPeriod]         = useState('30d');
  const [overview, setOverview]     = useState(null);
  const [trends, setTrends]         = useState(null);
  const [mastery, setMastery]       = useState(null);
  const [weakAreas, setWeakAreas]   = useState(null);
  const [sessions, setSessions]     = useState([]);

  const [overviewLoading, setOverviewLoading] = useState(true);
  const [chartsLoading,   setChartsLoading]   = useState(true);
  const [weakLoading,     setWeakLoading]     = useState(true);

  // Fetch overview + recent sessions + weak areas once (all-time)
  useEffect(() => {
    const fetchStatic = async () => {
      try {
        const [ovRes, sessRes] = await Promise.all([
          getOverviewApi(),
          getSessionsApi({ limit: 5 }),
        ]);
        setOverview(ovRes.data.overview);
        setSessions(sessRes.data.sessions);
      } catch (err) {
        toast.error(err.message || 'Failed to load dashboard');
      } finally {
        setOverviewLoading(false);
      }
    };

    const fetchWeak = async () => {
      try {
        const res = await getWeakAreasApi();
        setWeakAreas(res.data);
      } catch {
        // non-critical — don't surface
      } finally {
        setWeakLoading(false);
      }
    };

    fetchStatic();
    fetchWeak();
  }, []);

  // Fetch chart data on period change
  useEffect(() => {
    const fetchCharts = async () => {
      setChartsLoading(true);
      try {
        const [trendsRes, masteryRes] = await Promise.all([
          getTrendsApi(period),
          getTopicMasteryApi(period),
        ]);
        setTrends(trendsRes.data);
        setMastery(masteryRes.data.mastery);
      } catch (err) {
        toast.error(err.message || 'Failed to load chart data');
      } finally {
        setChartsLoading(false);
      }
    };
    fetchCharts();
  }, [period]);

  // Radar: scale evaluation scores (1–10) to 0–100
  const radarData = mastery
    ? [
        { subject: 'Behavioral',  score: mastery.behavioral.avgScore  ? Math.round(mastery.behavioral.avgScore  * 10) : 0 },
        { subject: 'Technical',   score: mastery.technical.avgScore   ? Math.round(mastery.technical.avgScore   * 10) : 0 },
        { subject: 'Situational', score: mastery.situational.avgScore ? Math.round(mastery.situational.avgScore * 10) : 0 },
      ]
    : [];

  const hasLineData  = (trends?.scoresOverTime?.length ?? 0) > 0;
  const hasRadarData = radarData.some((d) => d.score > 0);
  const isNewUser    = !overviewLoading && overview?.totalSessions === 0;

  // ── Empty state ────────────────────────────────────────────────────────────

  if (isNewUser) {
    return (
      <section className="welcome-panel animate-fade-in">
        <h1>Your interview workbook</h1>
        <p>Start with a résumé and a job description. Each session keeps your match report, practice questions, and feedback together.</p>
        <Link to="/sessions/new" className="workbook-action">Create your first session <ArrowRight size={16} /></Link>
        <div className="workflow">
          {[[FileText, 'Résumé match', 'Compare your skills with the role.'], [Microphone, 'Interview practice', 'Rehearse answers to tailored questions.'], [TrendUp, 'Progress', 'Review scores across sessions.']].map(([Icon, title, detail]) => (
            <div key={title}><Icon size={22} /><h2>{title}</h2><p>{detail}</p></div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">

      {/* ── Header + period filter ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            Welcome back, {user?.name?.split(' ')[0] ?? 'there'}
          </h1>
          <p className="text-muted mt-1 text-sm">Your interview preparation overview</p>
        </div>
        <div className="flex items-center gap-1 bg-surface border border-line rounded-lg p-1 shrink-0">
          {PERIODS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setPeriod(value)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                period === value
                  ? 'bg-primary-600 text-white'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Stat cards ── */}
      {overviewLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Total Sessions"
            value={overview?.totalSessions}
            icon={FileText}
            iconColor="text-primary-700 dark:text-primary-400"
            iconBg="bg-primary-400/10"
          />
          <StatCard
            label="Avg Match Score"
            value={overview?.avgMatchScore != null ? Math.round(overview.avgMatchScore) : null}
            icon={Target}
            iconColor="text-secondary-700 dark:text-secondary-400"
            iconBg="bg-secondary-400/10"
            suffix="%"
          />
          <StatCard
            label="Questions Answered"
            value={overview?.totalQuestionsAnswered}
            icon={Microphone}
            iconColor="text-accent-700 dark:text-accent-400"
            iconBg="bg-accent-400/10"
          />
          <StatCard
            label="Day Streak"
            value={overview?.streakDays ?? 0}
            icon={CalendarCheck}
            iconColor="text-orange-700 dark:text-orange-400"
            iconBg="bg-orange-400/10"
            suffix={overview?.streakDays === 1 ? ' day' : ' days'}
          />
        </div>
      )}

      {/* ── Charts row ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Line chart — scores over time */}
        <div className="bg-surface border border-line rounded-xl p-5">
          <h2 className="text-sm font-semibold text-ink mb-4">Scores Over Time</h2>
          {chartsLoading ? (
            <Skeleton className="h-52" />
          ) : !hasLineData ? (
            <div className="h-52 flex flex-col items-center justify-center text-center">
              <TrendUp size={28} className="text-muted mb-2" />
              <p className="text-muted text-sm">No analyzed sessions in this period</p>
              <Link to="/sessions/new" className="text-primary-700 dark:text-primary-400 text-xs mt-1.5 hover:underline">
                Create a session
              </Link>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <LineChart data={trends.scoresOverTime} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(var(--line))" />
                <XAxis
                  dataKey="date"
                  tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => v.slice(5)}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<ChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', color: 'rgb(var(--muted))' }} iconSize={8} iconType="circle" />
                <Line
                  type="monotone" dataKey="matchScore" name="Match"
                  stroke="var(--chart-earth)" strokeWidth={2}
                  dot={{ r: 3, fill: 'var(--chart-earth)' }} activeDot={{ r: 5 }}
                  connectNulls
                />
                <Line
                  type="monotone" dataKey="atsScore" name="ATS"
                  stroke="var(--chart-rust)" strokeWidth={2}
                  dot={{ r: 3, fill: 'var(--chart-rust)' }} activeDot={{ r: 5 }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Radar chart — topic mastery */}
        <div className="bg-surface border border-line rounded-xl p-5">
          <h2 className="text-sm font-semibold text-ink mb-4">Topic Mastery</h2>
          {chartsLoading ? (
            <Skeleton className="h-52" />
          ) : !hasRadarData ? (
            <div className="h-52 flex flex-col items-center justify-center text-center">
              <BookOpenText size={28} className="text-muted mb-2" />
              <p className="text-muted text-sm">No answered questions in this period</p>
              <Link to="/sessions" className="text-primary-700 dark:text-primary-400 text-xs mt-1.5 hover:underline">
                Go to sessions
              </Link>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <RadarChart data={radarData} margin={{ top: 0, right: 24, bottom: 0, left: 24 }}>
                <PolarGrid stroke="rgb(var(--line))" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgb(var(--muted))', fontSize: 12 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: 'rgb(var(--muted))', fontSize: 10 }} tickCount={4} />
                <Radar
                  name="Score" dataKey="score"
                  stroke="var(--chart-earth)" fill="var(--chart-earth)" fillOpacity={0.25} strokeWidth={2}
                />
                <Tooltip
                  content={({ active, payload }) =>
                    active && payload?.length ? (
                      <div className="bg-inset border border-line rounded-lg px-3 py-2 text-xs shadow-lg">
                        <p className="text-ink font-medium">{payload[0]?.payload?.subject}</p>
                        <p className="text-primary-700 dark:text-primary-400 font-semibold">{payload[0]?.value}/100</p>
                      </div>
                    ) : null
                  }
                />
              </RadarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* ── Bottom row: weak areas + recent sessions ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* AI coaching insights */}
        <div className="bg-surface border border-line rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <h2 className="text-sm font-semibold text-ink">Coaching notes</h2>
          </div>

          {weakLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </div>
          ) : !weakAreas?.weakAreas?.length ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <WarningCircle size={24} className="text-muted mb-2" />
              <p className="text-muted text-sm max-w-xs">
                {weakAreas?.summary || 'Answer more questions to unlock personalized coaching.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {weakAreas.summary && (
                <p className="text-xs text-muted bg-inset rounded-lg px-3 py-2 italic leading-relaxed">
                  {weakAreas.summary}
                </p>
              )}
              {weakAreas.weakAreas.map((wa, i) => (
                <div key={i} className="border border-line rounded-lg p-3">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-ink">{wa.area}</span>
                    <span className={`text-xs font-bold tabular-nums ${
                      wa.avgScore >= 7 ? 'text-earth-700 dark:text-earth-400' : wa.avgScore >= 5 ? 'text-yellow-700 dark:text-yellow-400' : 'text-red-700 dark:text-red-400'
                    }`}>
                      {wa.avgScore}/10
                    </span>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">{wa.recommendation}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent sessions */}
        <div className="bg-surface border border-line rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-ink">Recent Sessions</h2>
            <Link to="/sessions" className="text-xs text-primary-700 dark:text-primary-400 hover:text-primary-300 transition-colors">
              View all →
            </Link>
          </div>

          {sessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <FileText size={24} className="text-muted mb-2" />
              <p className="text-muted text-sm">No sessions yet</p>
              <Link to="/sessions/new" className="text-primary-700 dark:text-primary-400 text-xs mt-1.5 hover:underline">
                Create your first session
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {sessions.map((s) => (
                <Link
                  key={s._id}
                  to={`/sessions/${s._id}`}
                  className="flex items-center gap-3 p-3 rounded-lg border border-line hover:border-line transition-colors group"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-ink truncate">{s.resumeFileName}</p>
                    {(s.jobTitle || s.company) && (
                      <p className="text-xs text-muted truncate mt-0.5">
                        {[s.jobTitle, s.company].filter(Boolean).join(' @ ')}
                      </p>
                    )}
                  </div>
                  <ScoreBadge score={s.matchScore ?? null} />
                  <ArrowRight size={14} className="text-muted group-hover:text-muted transition-colors shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
