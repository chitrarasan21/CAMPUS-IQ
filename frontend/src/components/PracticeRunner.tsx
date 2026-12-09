import React, { useEffect, useState } from 'react';
import { CheckCircle2, Code2, Play, Sparkles, Timer, Trophy, XCircle } from 'lucide-react';
import { apiRequest } from '../api';
import { PracticeQuestion } from '../types';
import { VerificationBadge } from './VerificationBadge';
import { MarkdownBlock } from './MarkdownBlock';

interface PracticeRunnerProps {
  track: 'qpa' | 'cat' | 'mat' | 'coe';
  trackLabel: string;
  onAttemptSaved?: () => void;
}

export const PracticeRunner: React.FC<PracticeRunnerProps> = ({
  track,
  trackLabel,
  onAttemptSaved,
}) => {
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [topicFilter, setTopicFilter] = useState('all');
  const [mode, setMode] = useState<'practice' | 'mock'>('practice');

  // Practice mode state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<
    Record<number, { is_correct: boolean; correct_answer: string; explanation: string }>
  >({});
  const [aiExplain, setAiExplain] = useState<Record<number, string>>({});
  const [loadingExplain, setLoadingExplain] = useState<number | null>(null);

  // Mock test state
  const [mockStarted, setMockStarted] = useState(false);
  const [mockAnswers, setMockAnswers] = useState<Record<number, string>>({});
  const [mockResult, setMockResult] = useState<any>(null);
  const [mockHistory, setMockHistory] = useState<any[]>([]);
  const [elapsedSec, setElapsedSec] = useState(0);

  const loadData = async () => {
    setLoading(true);
    try {
      const [qs, hist] = await Promise.all([
        apiRequest<PracticeQuestion[]>(`/assessments/questions?track=${track}`),
        apiRequest<any[]>(`/assessments/mock/history?track=${track}`),
      ]);
      setQuestions(qs);
      setMockHistory(hist);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    setSelectedAnswers({});
    setFeedback({});
    setMockStarted(false);
    setMockResult(null);
    setTopicFilter('all');
  }, [track]);

  useEffect(() => {
    if (!mockStarted || mockResult) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [mockStarted, mockResult]);

  const topics = Array.from(new Set(questions.map((q) => q.topic)));
  const visibleQuestions =
    topicFilter === 'all' ? questions : questions.filter((q) => q.topic === topicFilter);

  const handleSubmitSingle = async (qId: number) => {
    const answer = selectedAnswers[qId];
    if (!answer) return;
    const res = await apiRequest('/assessments/attempt', {
      method: 'POST',
      body: JSON.stringify({ question_id: qId, submitted_answer: answer, time_spent_sec: 35 }),
    });
    setFeedback((prev) => ({ ...prev, [qId]: res }));
    onAttemptSaved?.();
  };

  const handleAskAiExplanation = async (q: PracticeQuestion) => {
    setLoadingExplain(q.id);
    try {
      const res = await apiRequest<{ explanation: string }>('/ai/doubt-solver', {
        method: 'POST',
        body: JSON.stringify({
          topic: `${trackLabel} - ${q.topic}`,
          doubt: `Explain the concept behind this question: ${q.prompt}`,
        }),
      });
      setAiExplain((prev) => ({ ...prev, [q.id]: res.explanation }));
    } finally {
      setLoadingExplain(null);
    }
  };

  const handleSubmitMock = async () => {
    const payload = {
      track,
      title: `[Simulated Demo] ${trackLabel} Timed Assessment`,
      answers: questions.map((q) => ({
        question_id: q.id,
        submitted_answer: mockAnswers[q.id] || '',
      })),
    };
    const res = await apiRequest('/assessments/mock', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setMockResult(res);
    setMockStarted(false);
    await loadData();
    onAttemptSaved?.();
  };

  if (loading) {
    return (
      <div className="glass-card rounded-2xl p-6 text-sm text-slate-500 dark:text-slate-400">
        Loading {trackLabel} practice bank...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900/80">
          <button
            onClick={() => setMode('practice')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              mode === 'practice'
                ? 'brand-gradient text-white shadow'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Topic Practice ({questions.length})
          </button>
          <button
            onClick={() => setMode('mock')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              mode === 'mock'
                ? 'brand-gradient text-white shadow'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Simulated Mock Assessment
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <VerificationBadge status="demo" label="Demo Practice Bank (Editable by Admin)" />
          {mode === 'practice' && (
            <select
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="all">All Topics ({topics.length})</option>
              {topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {mode === 'practice' ? (
        <div className="space-y-4">
          {visibleQuestions.length === 0 && (
            <div className="glass-card rounded-2xl p-6 text-sm text-slate-500">
              No questions found in this track yet. Administrators can add verified questions in the Admin Dashboard.
            </div>
          )}
          {visibleQuestions.map((q, index) => {
            const fb = feedback[q.id];
            return (
              <div key={q.id} className="glass-card rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-violet-500/15 px-2.5 py-0.5 text-xs font-semibold text-violet-700 dark:text-violet-300">
                      Q{index + 1} · {q.topic}
                    </span>
                    <span className="rounded-lg bg-slate-200/80 px-2 py-0.5 text-xs capitalize text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {q.difficulty}
                    </span>
                    {q.question_type === 'coding' && (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-pink-500/15 px-2 py-0.5 text-xs font-medium text-pink-600 dark:text-pink-300">
                        <Code2 className="h-3 w-3" /> Coding Concept
                      </span>
                    )}
                  </div>
                  {q.is_demo && <VerificationBadge status="demo" label="Demo Item" />}
                </div>

                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{q.prompt}</p>

                {q.starter_code && (
                  <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3.5 text-xs text-emerald-300">
                    <code>{q.starter_code}</code>
                  </pre>
                )}

                <div className="grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt) => {
                    const selected = selectedAnswers[q.id] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelectedAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                          selected
                            ? 'border-violet-500 bg-violet-500/15 text-violet-900 dark:text-white'
                            : 'border-slate-200 bg-white/60 text-slate-700 hover:border-violet-400/50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={!selectedAnswers[q.id]}
                    onClick={() => handleSubmitSingle(q.id)}
                    className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow disabled:opacity-40"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Check Answer
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAskAiExplanation(q)}
                    disabled={loadingExplain === q.id}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3.5 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {loadingExplain === q.id ? 'Generating...' : 'AI Step-by-Step Hint'}
                  </button>
                </div>

                {fb && (
                  <div
                    className={`rounded-xl border p-3.5 text-xs ${
                      fb.is_correct
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                        : 'border-rose-500/30 bg-rose-500/10 text-rose-900 dark:text-rose-200'
                    }`}
                  >
                    <div className="mb-1 flex items-center gap-1.5 font-semibold">
                      {fb.is_correct ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-500" />
                      )}
                      {fb.is_correct ? 'Correct!' : `Not quite — Correct answer: ${fb.correct_answer}`}
                    </div>
                    <p className="opacity-90">{fb.explanation}</p>
                  </div>
                )}

                {aiExplain[q.id] && (
                  <div className="rounded-xl border border-violet-500/30 bg-violet-500/5 p-3.5">
                    <MarkdownBlock text={aiExplain[q.id]} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-5">
          {!mockStarted && !mockResult && (
            <div className="glass-card rounded-2xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {trackLabel} Simulated Mock Assessment
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    Test yourself across {questions.length} {trackLabel} questions under timed conditions to detect weak areas. Results are clearly labeled as simulated practice analytics.
                  </p>
                </div>
                <Trophy className="h-8 w-8 shrink-0 text-pink-500" />
              </div>
              <button
                type="button"
                disabled={questions.length === 0}
                onClick={() => {
                  setMockAnswers({});
                  setMockResult(null);
                  setElapsedSec(0);
                  setMockStarted(true);
                }}
                className="brand-gradient inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-lg"
              >
                <Play className="h-4 w-4" /> Start Timed Mock ({questions.length} Questions)
              </button>
            </div>
          )}

          {mockStarted && (
            <div className="space-y-4">
              <div className="glass-card sticky top-2 z-10 flex items-center justify-between rounded-2xl px-5 py-3">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {trackLabel} Mock in Progress · {Object.keys(mockAnswers).length}/{questions.length} answered
                </span>
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-pink-500">
                    <Timer className="h-4 w-4" /> {Math.floor(elapsedSec / 60)}m {elapsedSec % 60}s
                  </span>
                  <button
                    type="button"
                    onClick={handleSubmitMock}
                    className="brand-gradient rounded-xl px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    Submit Mock
                  </button>
                </div>
              </div>

              {questions.map((q, idx) => (
                <div key={q.id} className="glass-card rounded-2xl p-5 space-y-3">
                  <div className="text-xs font-semibold text-violet-600 dark:text-violet-300">
                    Question {idx + 1} · {q.topic}
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{q.prompt}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setMockAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={`rounded-xl border px-3.5 py-2 text-left text-xs transition ${
                          mockAnswers[q.id] === opt
                            ? 'border-pink-500 bg-pink-500/15 font-semibold text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {mockResult && (
            <div className="glass-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <VerificationBadge status="demo" label="Simulated Mock Result" />
                  <h3 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
                    Score: {mockResult.score_percent}% ({mockResult.correct_count}/{mockResult.total_questions})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMockResult(null);
                    setMockStarted(false);
                  }}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-slate-700"
                >
                  Retake / Back
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {Object.entries(mockResult.topic_breakdown || {}).map(([topic, pct]: any) => (
                  <div key={topic} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                    <div className="flex justify-between text-xs font-medium">
                      <span>{topic}</span>
                      <span className={pct < 70 ? 'text-amber-500' : 'text-emerald-500'}>{pct}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {mockHistory.length > 0 && (
            <div className="glass-card rounded-2xl p-5 space-y-3">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Previous {trackLabel} Simulated Assessments
              </h4>
              <div className="space-y-2">
                {mockHistory.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/70 px-3.5 py-2.5 text-xs dark:border-slate-800"
                  >
                    <div>
                      <span className="font-semibold text-slate-900 dark:text-white">{m.title}</span>
                      <span className="ml-2 text-slate-500">{new Date(m.created_at).toLocaleDateString()}</span>
                    </div>
                    <span className="font-mono font-bold text-violet-600 dark:text-pink-400">
                      {m.score_percent}% ({m.correct_count}/{m.total_questions})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
