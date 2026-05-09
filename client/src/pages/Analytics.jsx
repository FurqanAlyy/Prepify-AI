import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell,
} from 'recharts';
import { BarChart2, Plus, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { getTrendsApi, getTopicMasteryApi, getOverviewApi } from '../api/analyticsApi';

// ── Helpers ───────────────────────────────────────────────────────────────────

const PERIODS = [
  { label: '7 days',   value: '7d' },
  { label: '30 days',  value: '30d' },
  { label: 'All time', value: 'all' },
];

const CATEGORY_LABELS = {
  behavioral:  'Behavioral',
  technical:   'Technical',
  situational: 'Situational',
};

const DIFFICULTY_COLORS = {
  easy:   'text-green-400',
  medium: 'text-yellow-400',
  hard:   'text-red-400',
};

function Skeleton({ className }) {
  return <div className={`bg-neutral-800 rounded-xl animate-pulse ${className}`} />;
}

function ScoreBar({ value, max = 10 }) {
  if (value == null) return <span className="text-neutral-600 text-xs">—</span>;
  const pct = (value / max) * 100;
  const color = pct >= 70 ? 'bg-green-500' : pct >= 50 ? 'bg-yellow-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-neutral-800 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-medium text-neutral-300 tabular-nums w-8 text-right">
        {value}/10
      </span>
    </div>
  );
}

function BarTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-neutral-800 border border-neutral-700 rounded-lg px-3 py-2 text-xs shadow-lg">
      <p className="text-neutral-400 mb-1">Week of {label}</p>
      <p className="text-primary-300 font-semibold">{payload[0]?.value} session{payload[0]?.value !== 1 ? 's' : ''}</p>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────

export default function Analytics() {
  const [period, setPeriod]   = useState('30d');
  const [trends, setTrends]   = useState(null);
  const [mastery, setMastery] = useState(null);
  const [overview, setOverview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      setIsLoading(true);
      try {
        const [trendsRes, masteryRes, overviewRes] = await Promise.all([
          getTrendsApi(period),
          getTopicMasteryApi(period),
          getOverviewApi(),
        ]);
        setTrends(trendsRes.data);
        setMastery(masteryRes.data.mastery);
        setOverview(overviewRes.data.overview);
      } catch (err) {
        toast.error(err.message || 'Failed to load analytics');
      } finally {
        setIsLoading(false);
      }
    };
    fetch();
  }, [period]);

  const noSessions  = !isLoading && overview?.totalSessions === 0;
  const weekData    = trends?.sessionsPerWeek ?? [];
  const hasWeekData = weekData.length > 0;

  // Format "2025-05-05" → "May 5"
  const formatWeek = (iso) => {
    const d = new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  // ── Empty state ────────────────────────────────────────────────────────────

  if (noSessions) {
    return (
      <div className="animate-fade-in flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-14 h-14 bg-primary-600/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <BarChart2 size={26} className="text-primary-400" />
        </div>
        <h1 className="text-xl font-bold text-white mb-2">No analytics yet</h1>
        <p className="text-neutral-400 text-sm mb-6 max-w-sm">
          Complete your first session to start tracking your performance over time.
        </p>
        <Link
          to="/sessions/new"
          className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-500 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors"
        >
          <Plus size={16} /> New Session
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">

      {/* ── Header + period filter ── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics</h1>
          <p className="text-neutral-400 mt-1 text-sm">Session activity and interview performance breakdown</p>
        </div>
        <div className="flex items-center gap-1 bg-neutral-900 border border-neutral-800 rounded-lg p-1">
          {PERIODS.map(({ label, value }) => (
            <button
              key={value}
              onClick={() => setPeriod(value)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                period === value
                  ? 'bg-primary-600 text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Sessions per week bar chart ── */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-white mb-4">Sessions Per Week</h2>
        {isLoading ? (
          <Skeleton className="h-52" />
        ) : !hasWeekData ? (
          <div className="h-52 flex flex-col items-center justify-center text-center">
            <AlertCircle size={26} className="text-neutral-700 mb-2" />
            <p className="text-neutral-500 text-sm">No sessions in this period</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={210}>
            <BarChart
              data={weekData.map((d) => ({ ...d, week: formatWeek(d.week) }))}
              margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#262626" vertical={false} />
              <XAxis
                dataKey="week"
                tick={{ fill: '#737373', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#737373', fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip content={<BarTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={48}>
                {weekData.map((_, i) => (
                  <Cell key={i} fill="#818cf8" fillOpacity={0.8} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── Topic mastery detail table ── */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-white mb-4">Topic Mastery Breakdown</h2>

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28" />)}
          </div>
        ) : !mastery || Object.values(mastery).every((m) => m.total === 0) ? (
          <div className="text-center py-8">
            <AlertCircle size={26} className="mx-auto mb-2 text-neutral-700" />
            <p className="text-neutral-500 text-sm">No answered questions in this period</p>
            <Link to="/sessions" className="text-primary-400 text-xs mt-1.5 inline-block hover:underline">
              Go to sessions
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {Object.entries(mastery).map(([cat, data]) => (
              <div key={cat} className="border border-neutral-800 rounded-xl p-4">
                {/* Category header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white capitalize">
                      {CATEGORY_LABELS[cat] ?? cat}
                    </span>
                    <span className="text-xs text-neutral-500">{data.total} answered</span>
                  </div>
                  <div className="flex items-center gap-2 min-w-[120px]">
                    <ScoreBar value={data.avgScore} />
                  </div>
                </div>

                {/* Difficulty sub-rows */}
                <div className="grid grid-cols-3 gap-3">
                  {['easy', 'medium', 'hard'].map((diff) => {
                    const d = data.byDifficulty[diff];
                    return (
                      <div key={diff} className="bg-neutral-800/60 rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className={`text-xs font-medium capitalize ${DIFFICULTY_COLORS[diff]}`}>
                            {diff}
                          </span>
                          <span className="text-xs text-neutral-500">{d.count} q</span>
                        </div>
                        <ScoreBar value={d.avgScore} />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Quick stat cards ── */}
      {!isLoading && overview && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total Sessions',       value: overview.totalSessions },
            { label: 'Questions Answered',   value: overview.totalQuestionsAnswered },
            { label: 'Avg Interview Score',  value: overview.avgInterviewScore != null ? `${overview.avgInterviewScore}/10` : null },
          ].map(({ label, value }) => (
            <div key={label} className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-white mb-1">
                {value != null ? value : <span className="text-neutral-600">—</span>}
              </div>
              <div className="text-neutral-500 text-xs">{label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
