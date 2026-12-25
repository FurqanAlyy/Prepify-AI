import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft } from '@phosphor-icons/react/ArrowLeft';
import { ArrowRight } from '@phosphor-icons/react/ArrowRight';
import { CheckCircle } from '@phosphor-icons/react/CheckCircle';
import { CircleNotch } from '@phosphor-icons/react/CircleNotch';
import { Cards } from '@phosphor-icons/react/Cards';
import { ArrowCounterClockwise } from '@phosphor-icons/react/ArrowCounterClockwise';
import { Trophy } from '@phosphor-icons/react/Trophy';
import { ChartBar } from '@phosphor-icons/react/ChartBar';
import { CaretDown } from '@phosphor-icons/react/CaretDown';
import { CaretUp } from '@phosphor-icons/react/CaretUp';
import toast from 'react-hot-toast';

import { getSessionByIdApi } from '../api/sessionApi';
import { generateQuestionsApi, getQuestionsApi, submitAnswerApi } from '../api/questionApi';
import QuestionCard from '../components/QuestionCard';
import EvaluationCard from '../components/EvaluationCard';
import VoiceInputButton from '../components/VoiceInputButton';

// ── Helpers ───────────────────────────────────────────────────────────────────

const avg = (arr) => (arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : 0);

const GENERATING_MESSAGES = [
  'Analyzing your resume and job description…',
  'Crafting personalized interview questions…',
  'Tailoring difficulty levels…',
  'Building behavioral scenarios…',
  'Preparing technical deep-dives…',
  'Almost ready…',
];

// ── Sub-steps ─────────────────────────────────────────────────────────────────

function GeneratingScreen() {
  const [msgIdx, setMsgIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setMsgIdx((i) => Math.min(i + 1, GENERATING_MESSAGES.length - 1)),
      1800
    );
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center py-24 animate-fade-in">
      <div className="w-16 h-16 bg-primary-600/20 rounded-2xl flex items-center justify-center mb-6">
        <Cards size={28} className="text-primary-700 dark:text-primary-400 animate-pulse" />
      </div>
      <h2 className="text-ink font-semibold text-lg mb-2">Generating Questions</h2>
      <p className="text-muted text-sm text-center max-w-xs transition-all duration-500">
        {GENERATING_MESSAGES[msgIdx]}
      </p>
      <div className="flex gap-1 mt-8">
        {GENERATING_MESSAGES.map((_, i) => (
          <div
            key={i}
            className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
              i <= msgIdx ? 'bg-primary-500' : 'bg-line'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function ConfigStep({ session, onGenerate }) {
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState('mixed');
  const [dist, setDist] = useState({ behavioral: 3, technical: 4, situational: 3 });

  // Rebalance distribution whenever count changes
  const applyCount = (n) => {
    setCount(n);
    const b = Math.round(n * 0.3);
    const t = Math.round(n * 0.4);
    const s = n - b - t;
    setDist({ behavioral: b, technical: t, situational: Math.max(0, s) });
  };

  const setDistField = (field, val) => {
    const clamped = Math.max(0, Math.min(count, Number(val)));
    setDist((prev) => ({ ...prev, [field]: clamped }));
  };

  const distTotal = dist.behavioral + dist.technical + dist.situational;
  const valid = distTotal === count;

  return (
    <div className="max-w-lg mx-auto animate-fade-in">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-ink mb-2">Configure Interview</h2>
        <p className="text-muted text-sm">
          Practicing for{' '}
          <span className="text-ink font-medium">
            {[session?.jobTitle, session?.company].filter(Boolean).join(' @ ') || 'your target role'}
          </span>
        </p>
      </div>

      <div className="bg-surface border border-line rounded-xl p-6 space-y-6">
        {/* Question count */}
        <div>
          <div className="flex justify-between mb-2">
            <label className="text-sm font-medium text-ink">Total Questions</label>
            <span className="text-primary-700 dark:text-primary-400 font-bold">{count}</span>
          </div>
          <input
            type="range" min={5} max={20} value={count}
            onChange={(e) => applyCount(Number(e.target.value))}
            className="w-full accent-primary-500 cursor-pointer"
          />
          <div className="flex justify-between text-xs text-muted mt-1">
            <span>5 (quick)</span><span>20 (thorough)</span>
          </div>
        </div>

        {/* Difficulty */}
        <div>
          <label className="block text-sm font-medium text-ink mb-2">Difficulty</label>
          <div className="grid grid-cols-4 gap-2">
            {['easy', 'medium', 'hard', 'mixed'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`py-2 rounded-lg text-sm font-medium capitalize transition-colors border ${
                  difficulty === d
                    ? 'bg-primary-600 border-primary-600 text-white'
                    : 'bg-inset border-line text-muted hover:border-line'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Category distribution */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-ink">Category Split</label>
            <span className={`text-xs font-medium ${valid ? 'text-earth-700 dark:text-earth-400' : 'text-red-700 dark:text-red-400'}`}>
              {distTotal}/{count}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { key: 'behavioral',  label: 'Behavioral',  color: 'text-earth-700 dark:text-earth-400' },
              { key: 'technical',   label: 'Technical',   color: 'text-orange-700 dark:text-orange-400' },
              { key: 'situational', label: 'Situational', color: 'text-orange-700 dark:text-orange-400' },
            ].map(({ key, label, color }) => (
              <div key={key} className="text-center">
                <p className={`text-xs font-medium mb-1 ${color}`}>{label}</p>
                <input
                  type="number" min={0} max={count} value={dist[key]}
                  onChange={(e) => setDistField(key, e.target.value)}
                  className="w-full bg-inset border border-line text-ink text-center rounded-lg py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            ))}
          </div>
          {!valid && (
            <p className="text-xs text-red-700 dark:text-red-400 mt-2 text-center">
              Values must sum to {count} (currently {distTotal})
            </p>
          )}
        </div>
      </div>

      <button
        onClick={() => valid && onGenerate({ count, difficulty, distribution: dist })}
        disabled={!valid}
        className="w-full mt-6 flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors"
      >
        <Cards size={16} />
        Generate Interview Questions
      </button>
    </div>
  );
}

function CompletionStep({ questions, sessionId }) {
  const answeredQs = questions.filter((q) => q.userAnswer && q.evaluation?.overall);
  const overallAvg  = avg(answeredQs.map((q) => q.evaluation.overall));

  const byCategory = ['behavioral', 'technical', 'situational'].map((cat) => {
    const catQs = answeredQs.filter((q) => q.category === cat);
    return {
      cat,
      count: catQs.length,
      avg: avg(catQs.map((q) => q.evaluation.overall)),
    };
  });

  const scoreColor = overallAvg >= 7 ? 'text-earth-700 dark:text-earth-400' : overallAvg >= 5 ? 'text-yellow-700 dark:text-yellow-400' : 'text-red-700 dark:text-red-400';

  return (
    <div className="max-w-lg mx-auto text-center animate-fade-in">
      <div className="w-20 h-20 bg-earth-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6">
        <Trophy size={36} className="text-earth-700 dark:text-earth-400" />
      </div>
      <h2 className="text-2xl font-bold text-ink mb-2">Interview Complete!</h2>
      <p className="text-muted text-sm mb-8">
        You answered {answeredQs.length} of {questions.length} questions
      </p>

      {/* Overall score */}
      <div className="bg-surface border border-line rounded-xl p-6 mb-4">
        <p className="text-muted text-sm mb-1">Average Overall Score</p>
        <p className={`text-5xl font-bold ${scoreColor}`}>
          {overallAvg.toFixed(1)}
          <span className="text-2xl text-muted">/10</span>
        </p>
      </div>

      {/* Category breakdown */}
      <div className="bg-surface border border-line rounded-xl p-5 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <ChartBar size={15} className="text-muted" />
          <h3 className="text-sm font-medium text-ink">By Category</h3>
        </div>
        <div className="space-y-3">
          {byCategory.filter((c) => c.count > 0).map(({ cat, count, avg: catAvg }) => {
            const pct = (catAvg / 10) * 100;
            return (
              <div key={cat}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="capitalize text-muted">{cat} ({count}q)</span>
                  <span className="text-ink font-medium">{catAvg.toFixed(1)}/10</span>
                </div>
                <div className="h-1.5 bg-inset rounded-full">
                  <div
                    className={`h-full rounded-full ${catAvg >= 7 ? 'bg-earth-500' : catAvg >= 5 ? 'bg-yellow-500' : 'bg-red-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex gap-3">
        <Link
          to={`/sessions/${sessionId}`}
          className="flex-1 py-2.5 rounded-xl border border-line text-ink hover:text-ink hover:border-line text-sm font-medium transition-colors text-center"
        >
          Back to Session
        </Link>
        <Link
          to="/dashboard"
          className="flex-1 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 text-white text-sm font-semibold transition-colors text-center"
        >
          Dashboard
        </Link>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function InterviewSession() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [step, setStep] = useState('loading');
  const [session, setSession] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Per-question local state
  const [answer, setAnswer] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showEval, setShowEval] = useState(false);

  const textareaRef = useRef(null);

  // Load session + check for existing questions
  useEffect(() => {
    const init = async () => {
      try {
        const [sessRes, qRes] = await Promise.all([
          getSessionByIdApi(id),
          getQuestionsApi(id),
        ]);
        setSession(sessRes.data.session);
        const qs = qRes.data.questions;

        if (qs.length > 0) {
          setQuestions(qs);
          const firstUnanswered = qs.findIndex((q) => !q.userAnswer);
          if (firstUnanswered === -1) {
            setStep('complete');
          } else {
            setCurrentIndex(firstUnanswered);
            setShowEval(false);
            setStep('interview');
          }
        } else {
          setStep('config');
        }
      } catch (err) {
        toast.error(err.message || 'Failed to load session');
        navigate(`/sessions/${id}`);
      }
    };
    init();
  }, [id, navigate]);

  // Sync answer field when navigating between questions
  useEffect(() => {
    if (step !== 'interview') return;
    textareaRef.current?.focus();
  }, [currentIndex, step, questions]);

  const handleGenerate = async (config) => {
    setStep('generating');
    try {
      const res = await generateQuestionsApi(id, config);
      setQuestions(res.data.questions);
      setCurrentIndex(0);
      setAnswer('');
      setShowEval(false);
      setStep('interview');
      toast.success(`${res.data.questions.length} questions ready!`);
    } catch (err) {
      toast.error(err.message || 'Generation failed');
      setStep('config');
    }
  };

  const handleSubmitAnswer = async () => {
    if (answer.trim().length < 10) {
      toast.error('Please write at least 10 characters');
      return;
    }
    setIsSubmitting(true);
    try {
      const q = questions[currentIndex];
      const res = await submitAnswerApi(id, q._id, answer.trim());
      // Update local questions array with evaluated question
      setQuestions((prev) => prev.map((qItem) => qItem._id === q._id ? res.data.question : qItem));
      setShowEval(true);
      toast.success('Answer submitted!');
    } catch (err) {
      toast.error(err.message || 'Submission failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectQuestion = (index) => {
    setCurrentIndex(index);
    setAnswer(questions[index].userAnswer || '');
    setShowEval(Boolean(questions[index].userAnswer));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      selectQuestion(currentIndex + 1);
    } else if (questions.some((q) => !q.userAnswer)) {
      selectQuestion(questions.findIndex((q) => !q.userAnswer));
    } else {
      setStep('complete');
    }
  };

  const handleVoiceTranscript = useCallback((transcript) => {
    setAnswer((prev) => (prev ? prev + ' ' + transcript : transcript));
  }, []);

  // ── Render ────────────────────────────────────────────────────────────────

  if (step === 'loading') {
    return (
      <div className="flex items-center justify-center py-32">
        <CircleNotch size={28} className="animate-spin text-primary-700 dark:text-primary-400" />
      </div>
    );
  }

  if (step === 'config') return <ConfigStep session={session} onGenerate={handleGenerate} />;
  if (step === 'generating') return <GeneratingScreen />;
  if (step === 'complete') return <CompletionStep questions={questions} sessionId={id} />;

  // ── Interview step ────────────────────────────────────────────────────────
  const currentQ = questions[currentIndex];
  const isAnswered = !!currentQ?.userAnswer;
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;
  const answeredCount = questions.filter((q) => q.userAnswer).length;

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link to={`/sessions/${id}`} className="text-muted hover:text-ink transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1">
          <h1 className="text-lg font-bold text-ink">Interview Practice</h1>
          {session?.jobTitle && (
            <p className="text-muted text-xs">{[session.jobTitle, session.company].filter(Boolean).join(' @ ')}</p>
          )}
        </div>
        <button
          onClick={() => setStep('config')}
          title="Restart with new config"
          className="flex items-center gap-1.5 text-xs text-muted hover:text-ink border border-line px-2.5 py-1.5 rounded-lg transition-colors"
        >
          <ArrowCounterClockwise size={12} /> Restart
        </button>
      </div>

      {/* Progress bar */}
      <div className="mb-6">
        <div className="flex justify-between text-xs text-muted mb-1.5">
          <span>Question {currentIndex + 1} of {questions.length}</span>
          <span>{answeredCount} answered</span>
        </div>
        <div className="h-1.5 bg-inset rounded-full overflow-hidden">
          <div
            className="h-full bg-primary-500 rounded-full transition-all duration-500"
            style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
          />
        </div>
        {/* Question dots */}
        <div className="flex gap-1 mt-2 flex-wrap">
          {questions.map((q, i) => (
            <button
              key={q._id}
              disabled={isSubmitting}
              onClick={() => selectQuestion(i)}
              className={`w-2 h-2 rounded-full transition-colors ${
                i === currentIndex ? 'bg-primary-500 scale-125' :
                q.userAnswer ? 'bg-earth-500/60' : 'bg-line'
              }`}
              title={`Q${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Question card */}
      <QuestionCard question={currentQ} index={currentIndex} total={questions.length} />

      {/* Answer area */}
      <div className="mt-4 bg-surface border border-line rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <label className="text-sm font-medium text-ink">Your Answer</label>
          <div className="flex items-center gap-3">
            <VoiceInputButton onTranscript={handleVoiceTranscript} disabled={isSubmitting || isAnswered} />
            <span className="text-xs text-muted">{wordCount} words</span>
          </div>
        </div>

        <textarea
          ref={textareaRef}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          disabled={isSubmitting || isAnswered}
          placeholder="Type your answer here, or use Voice Input to speak your response…"
          rows={7}
          className="w-full bg-inset border border-line text-ink placeholder-muted rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        />

        {/* Submit / Next row */}
        <div className="flex items-center justify-between mt-3 gap-3">
          {!isAnswered ? (
            <button
              onClick={handleSubmitAnswer}
              disabled={isSubmitting || answer.trim().length < 10}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors"
            >
              {isSubmitting ? (
                <><CircleNotch size={14} className="animate-spin" /> Evaluating…</>
              ) : (
                <><CheckCircle size={14} /> Submit Answer</>
              )}
            </button>
          ) : (
            <div className="flex items-center gap-2 text-sm text-earth-700 dark:text-earth-400">
              <CheckCircle size={15} /> Answer submitted
            </div>
          )}

          {isAnswered && (
            <button
              onClick={handleNext}
              className="flex items-center gap-2 bg-inset hover:bg-line border border-line text-ink font-medium px-5 py-2.5 rounded-xl text-sm transition-colors"
            >
              {answeredCount < questions.length || currentIndex < questions.length - 1 ? (
                <><ArrowRight size={14} /> Next Question</>
              ) : (
                <><Trophy size={14} /> Finish Interview</>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Evaluation (expandable) */}
      {isAnswered && currentQ?.evaluation?.overall && (
        <div className="mt-2">
          <button
            onClick={() => setShowEval((v) => !v)}
            className="flex items-center gap-2 text-xs text-muted hover:text-ink py-2 transition-colors"
          >
            {showEval ? <CaretUp size={13} /> : <CaretDown size={13} />}
            {showEval ? 'Hide' : 'Show'} AI evaluation (score: {currentQ.evaluation.overall}/10)
          </button>
          {showEval && <EvaluationCard evaluation={currentQ.evaluation} />}
        </div>
      )}
    </div>
  );
}
