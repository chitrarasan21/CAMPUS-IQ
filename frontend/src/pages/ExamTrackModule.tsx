import React, { useEffect, useState } from 'react';
import { BookOpen, CalendarPlus, CheckSquare, Sparkles, Target, Trash2 } from 'lucide-react';
import { apiRequest } from '../api';
import { InstitutionalConfigItem, StudyPlanItem } from '../types';
import { VerificationBadge } from '../components/VerificationBadge';
import { PracticeRunner } from '../components/PracticeRunner';
import { MarkdownBlock } from '../components/MarkdownBlock';
import { ModuleVideoCentre } from '../components/ModuleVideoCentre';

interface ExamTrackModuleProps {
  track: 'cat' | 'mat';
}

export const ExamTrackModule: React.FC<ExamTrackModuleProps> = ({ track }) => {
  const isCat = track === 'cat';
  const moduleNum = isCat ? '07' : '08';
  const trackName = isCat ? 'CAT Track' : 'MAT Track';

  const [overview, setOverview] = useState<any>(null);
  const [studyItems, setStudyItems] = useState<StudyPlanItem[]>([]);
  const [tab, setTab] = useState<'syllabus' | 'videos' | 'practice' | 'planner'>('syllabus');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDate, setNewTaskDate] = useState(new Date().toISOString().slice(0, 10));
  const [roadmapMd, setRoadmapMd] = useState('');
  const [generatingPlan, setGeneratingPlan] = useState(false);

  const loadAll = async () => {
    const [mod, items] = await Promise.all([
      apiRequest(`/modules/${track}`),
      apiRequest<StudyPlanItem[]>(`/assessments/study-plan?track=${track}`),
    ]);
    setOverview(mod);
    setStudyItems(items);
  };

  useEffect(() => {
    setTab('syllabus');
    setRoadmapMd('');
    loadAll();
  }, [track]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    await apiRequest('/assessments/study-plan', {
      method: 'POST',
      body: JSON.stringify({
        track,
        title: newTaskTitle,
        topic: `${track.toUpperCase()} Study Session`,
        scheduled_date: newTaskDate,
        duration_mins: 45,
      }),
    });
    setNewTaskTitle('');
    await loadAll();
  };

  const handleCycleStatus = async (item: StudyPlanItem) => {
    const next =
      item.status === 'pending'
        ? 'in_progress'
        : item.status === 'in_progress'
        ? 'completed'
        : 'pending';
    await apiRequest(`/assessments/study-plan/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: next }),
    });
    await loadAll();
  };

  const handleDeleteItem = async (id: number) => {
    await apiRequest(`/assessments/study-plan/${id}`, { method: 'DELETE' });
    await loadAll();
  };

  const handleAiSchedule = async () => {
    setGeneratingPlan(true);
    try {
      await apiRequest('/ai/study-plan-generate', {
        method: 'POST',
        body: JSON.stringify({ track, days: 4 }),
      });
      const planRes = await apiRequest<{ plan_markdown: string }>('/ai/learning-plan', {
        method: 'POST',
        body: JSON.stringify({ track, hours_per_week: 6 }),
      });
      setRoadmapMd(planRes.plan_markdown);
      await loadAll();
    } finally {
      setGeneratingPlan(false);
    }
  };

  const spec: InstitutionalConfigItem | undefined = overview?.configs?.[0];
  const stats = overview?.analytics?.by_track?.[track];
  const weakForTrack = (overview?.analytics?.weak_topics || []).filter((w: any) => w.track === track);

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="brand-gradient rounded-2xl p-3 text-white">
              {isCat ? <Target className="h-6 w-6" /> : <BookOpen className="h-6 w-6" />}
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Module {moduleNum} · {trackName}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isCat
                  ? 'Dedicated institution-specific CAT preparation track (independent from MAT).'
                  : 'Completely separate institution-specific MAT preparation track (independent from CAT).'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900/80">
            {[
              { id: 'syllabus', label: 'Intro & Syllabus' },
              { id: 'videos', label: 'Video Learning Centre' },
              { id: 'practice', label: 'Practice & Mock Tests' },
              { id: 'planner', label: 'Daily Planner & Analytics' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as any)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tab === t.id ? 'brand-gradient text-white shadow' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'syllabus' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-card rounded-2xl p-5 lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Official {track.toUpperCase()} Specification
              </h2>
              <VerificationBadge
                status={spec?.verification_status === 'verified' ? 'verified' : 'needs_verification'}
                label={spec?.verification_status === 'verified' ? 'Admin Verified' : 'Institution-Specific · Needs Verification'}
              />
            </div>

            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {spec?.official_definition}
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 p-3.5 text-xs dark:border-slate-800">
                <div className="text-slate-500">Official Full Form</div>
                <div className="mt-1 font-bold text-slate-900 dark:text-white">
                  {spec?.metadata?.full_form || 'Pending Institutional Verification'}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200/80 p-3.5 text-xs dark:border-slate-800">
                <div className="text-slate-500">Exam Pattern</div>
                <div className="mt-1 font-bold text-slate-900 dark:text-white">
                  {spec?.metadata?.exam_pattern || 'Configurable by Admin'}
                </div>
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-violet-500">
                {track.toUpperCase()} Topic Syllabus
              </div>
              <div className="flex flex-wrap gap-2">
                {(spec?.metadata?.syllabus_topics || []).map((topic: string) => (
                  <span
                    key={topic}
                    className="rounded-xl border border-violet-500/25 bg-violet-500/10 px-3 py-1.5 text-xs font-medium text-violet-700 dark:text-violet-300"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 lg:col-span-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {track.toUpperCase()} Readiness Snapshot
            </h2>
            <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
              <div className="text-xs text-slate-500">Track Practice Accuracy</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                {stats ? `${stats.accuracy}% (${stats.correct}/${stats.total})` : 'No attempts logged yet'}
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isCat
                ? 'CAT questions, study schedules, and analytics are stored strictly under the CAT track and never mixed with MAT.'
                : 'MAT questions, study schedules, and analytics are completely separate from CAT and customized independently.'}
            </p>
            <button
              type="button"
              onClick={() => setTab('practice')}
              className="brand-gradient w-full rounded-xl py-2.5 text-xs font-semibold text-white"
            >
              Start {track.toUpperCase()} Practice →
            </button>
          </div>
        </div>
      )}

      {tab === 'videos' && (
        <ModuleVideoCentre
          moduleId={track}
          moduleTitle={`Module ${moduleNum} · ${trackName}`}
          onNavigateAction={(action) => {
            if (action === 'syllabus' || action === 'practice' || action === 'planner') {
              setTab(action);
            }
          }}
        />
      )}

      {tab === 'practice' && (
        <PracticeRunner track={track} trackLabel={trackName} onAttemptSaved={loadAll} />
      )}

      {tab === 'planner' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-card rounded-2xl p-5 lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                {track.toUpperCase()} Daily Study Planner
              </h2>
              <button
                type="button"
                onClick={handleAiSchedule}
                disabled={generatingPlan}
                className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {generatingPlan ? 'Generating...' : 'AI Auto-Schedule 4 Days'}
              </button>
            </div>

            <form onSubmit={handleAddTask} className="flex flex-wrap gap-2">
              <input
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                placeholder={`Add ${track.toUpperCase()} study task...`}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <input
                type="date"
                value={newTaskDate}
                onChange={(e) => setNewTaskDate(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl border border-violet-500/40 bg-violet-500/15 px-3.5 py-2 text-xs font-semibold text-violet-700 dark:text-violet-300"
              >
                <CalendarPlus className="h-3.5 w-3.5" /> Add
              </button>
            </form>

            <div className="space-y-2">
              {studyItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 px-3.5 py-2.5 text-xs dark:border-slate-800"
                >
                  <button
                    type="button"
                    onClick={() => handleCycleStatus(item)}
                    className="flex items-center gap-2.5 text-left"
                  >
                    <CheckSquare
                      className={`h-4 w-4 shrink-0 ${
                        item.status === 'completed'
                          ? 'text-emerald-500'
                          : item.status === 'in_progress'
                          ? 'text-amber-500'
                          : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <div
                        className={`font-semibold ${
                          item.status === 'completed' ? 'line-through opacity-60' : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.scheduled_date} · {item.duration_mins}m · <span className="capitalize">{item.status.replace('_', ' ')}</span>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item.id)}
                    className="text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 lg:col-span-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              {track.toUpperCase()} Weak-Area Detection
            </h2>
            {weakForTrack.length === 0 ? (
              <p className="text-xs text-slate-500">
                No weak {track.toUpperCase()} topics flagged below 70%. Complete practice sets or a mock test to surface focus areas.
              </p>
            ) : (
              weakForTrack.map((w: any) => (
                <div key={w.topic} className="flex justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs">
                  <span className="font-semibold">{w.topic}</span>
                  <span className="font-mono font-bold text-amber-500">{w.accuracy}%</span>
                </div>
              ))
            )}
            {roadmapMd && (
              <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-3.5">
                <MarkdownBlock text={roadmapMd} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
