import React, { useEffect, useState } from 'react';
import { CheckCircle2, Compass, Layers, Sparkles } from 'lucide-react';
import { apiRequest } from '../api';
import { InstitutionalConfigItem } from '../types';
import { VerificationBadge } from '../components/VerificationBadge';
import { PracticeRunner } from '../components/PracticeRunner';
import { MarkdownBlock } from '../components/MarkdownBlock';
import { ModuleVideoCentre } from '../components/ModuleVideoCentre';

export const QpaModule: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [tab, setTab] = useState<'overview' | 'videos' | 'practice' | 'roadmap'>('overview');
  const [aiPlan, setAiPlan] = useState('');
  const [loadingPlan, setLoadingPlan] = useState(false);

  const loadOverview = () => {
    apiRequest('/modules/qpa').then(setOverview);
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const generateQpaPlan = async () => {
    setLoadingPlan(true);
    try {
      const res = await apiRequest<{ plan_markdown: string }>('/ai/learning-plan', {
        method: 'POST',
        body: JSON.stringify({ track: 'qpa', hours_per_week: 8 }),
      });
      setAiPlan(res.plan_markdown);
    } finally {
      setLoadingPlan(false);
    }
  };

  const configs: InstitutionalConfigItem[] = overview?.configs || [];
  const qpaStats = overview?.analytics?.by_track?.qpa;
  const weakTopics = (overview?.analytics?.weak_topics || []).filter((w: any) => w.track === 'qpa');

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="brand-gradient rounded-2xl p-3 text-white">
              <Layers className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Module 01 · My QPA
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Understand portal concepts, follow a step-by-step roadmap, practice coding & assessments.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900/80">
            {[
              { id: 'overview', label: 'Portal Concepts & Guide' },
              { id: 'videos', label: 'Video Learning Centre' },
              { id: 'practice', label: 'Practice & Mock Tests' },
              { id: 'roadmap', label: 'Roadmap & Weak Topics' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as any)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'brand-gradient text-white shadow'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                QPA Portal Concepts & Institutional Verification
              </h2>
              <VerificationBadge status="needs_verification" label="Official Rules Controlled by Admin" />
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Below are the portal concepts visible in reference portal screens (Queue Status, Lock-in, Earning Mode, Reward History, Allocation Status). CampusIQ explains them strictly from verified institutional documentation—any unverified item is flagged rather than guessed.
            </p>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {configs.map((cfg) => (
                <div
                  key={cfg.id}
                  className="rounded-2xl border border-slate-200/80 bg-white/60 p-4 space-y-2 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{cfg.title}</h3>
                    <VerificationBadge
                      status={cfg.verification_status === 'verified' ? 'verified' : 'needs_verification'}
                      label={cfg.verification_status === 'verified' ? 'Verified' : 'Verify Doc'}
                    />
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {cfg.official_definition}
                  </p>
                  {cfg.metadata?.demo_placeholder_label && (
                    <div className="rounded-lg bg-violet-500/10 px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:text-violet-300">
                      {cfg.metadata.demo_placeholder_label}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Step-by-Step Preparation Guide
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { step: 'Step 1', title: 'Verify Rules First', desc: 'Check whether your Admin has published official QPA guidelines & queue/lock-in rules.' },
                { step: 'Step 2', title: 'Core CS Foundations', desc: 'Master hashing, binary search, SQL aggregates, and clean code tracing.' },
                { step: 'Step 3', title: 'Timed Practice', desc: 'Solve topic-wise MCQs & coding patterns without peeking at solutions.' },
                { step: 'Step 4', title: 'Close Weak Areas', desc: 'Run a simulated mock test and drill every topic under 70% accuracy.' },
              ].map((s) => (
                <div key={s.step} className="rounded-xl border border-slate-200/70 p-3.5 dark:border-slate-800">
                  <span className="text-[11px] font-bold uppercase text-pink-500">{s.step}</span>
                  <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{s.title}</div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'videos' && (
        <ModuleVideoCentre
          moduleId="qpa"
          moduleTitle="Module 01 · My QPA"
          onNavigateAction={(action) => {
            if (action === 'overview' || action === 'practice' || action === 'roadmap') {
              setTab(action);
            }
          }}
        />
      )}

      {tab === 'practice' && (
        <PracticeRunner track="qpa" trackLabel="My QPA" onAttemptSaved={loadOverview} />
      )}

      {tab === 'roadmap' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="glass-card rounded-2xl p-5 lg:col-span-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              QPA Performance & Weak-Topic Detection
            </h2>
            <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
              <div className="text-xs text-slate-500">Current QPA Practice Accuracy</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                {qpaStats ? `${qpaStats.accuracy}% (${qpaStats.correct}/${qpaStats.total})` : 'No attempts yet'}
              </div>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-amber-500">
                Weak Areas Identified
              </div>
              {weakTopics.length === 0 ? (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> No weak QPA topics below 70% right now—try a mock test to stress-test!
                </div>
              ) : (
                weakTopics.map((w: any) => (
                  <div key={w.topic} className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs">
                    <span className="font-semibold text-amber-900 dark:text-amber-200">{w.topic}</span>
                    <span className="font-mono font-bold text-amber-600 dark:text-amber-300">{w.accuracy}%</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="h-5 w-5 text-violet-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Personalized QPA AI Learning Roadmap
                </h2>
              </div>
              <button
                type="button"
                onClick={generateQpaPlan}
                disabled={loadingPlan}
                className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {loadingPlan ? 'Building Roadmap...' : 'Generate AI Roadmap'}
              </button>
            </div>
            {aiPlan ? (
              <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-4">
                <MarkdownBlock text={aiPlan} />
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click "Generate AI Roadmap" to build a personalized 4-week QPA preparation plan tailored to your department, skill level, and weak topics.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
