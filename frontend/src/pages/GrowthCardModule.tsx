import React, { useEffect, useState } from 'react';
import { Award, ShieldAlert, Sparkles, TrendingUp, Users } from 'lucide-react';
import { apiRequest } from '../api';
import { InstitutionalConfigItem } from '../types';
import { VerificationBadge } from '../components/VerificationBadge';
import { ProgressRing } from '../components/Charts';
import { MarkdownBlock } from '../components/MarkdownBlock';
import { ModuleVideoCentre } from '../components/ModuleVideoCentre';

export const GrowthCardModule: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [tab, setTab] = useState<'overview' | 'videos'>('overview');
  const [aiAdvice, setAiAdvice] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);

  useEffect(() => {
    apiRequest('/modules/growth_card').then(setOverview);
  }, []);

  const generateAdvice = async () => {
    setLoadingAi(true);
    try {
      const res = await apiRequest<{ plan_markdown: string }>('/ai/learning-plan', {
        method: 'POST',
        body: JSON.stringify({ track: 'growth_card', hours_per_week: 6 }),
      });
      setAiAdvice(res.plan_markdown);
    } finally {
      setLoadingAi(false);
    }
  };

  const configs: InstitutionalConfigItem[] = overview?.configs || [];
  const analytics = overview?.analytics;
  const readiness = analytics
    ? Math.round((analytics.overall_accuracy * 0.5) + (analytics.study_completion_percent * 0.5))
    : 0;

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="brand-gradient rounded-2xl p-3 text-white">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Module 02 · Growth Card
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Career readiness, skill progress, Skill Passport & institutional metric verification.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <VerificationBadge status="needs_verification" label="No Invented Formulas" />
            <div className="flex gap-2 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900/80">
              {[
                { id: 'overview', label: 'Overview & Metrics' },
                { id: 'videos', label: 'Video Learning Centre' },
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
      </div>

      {tab === 'videos' ? (
        <ModuleVideoCentre
          moduleId="growth_card"
          moduleTitle="Module 02 · Growth Card"
          onNavigateAction={(action) => {
            if (action === 'overview') setTab('overview');
          }}
        />
      ) : (
        <>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="glass-card rounded-2xl p-5 lg:col-span-4 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Practice-Based Career Readiness
          </h2>
          <div className="flex items-center gap-4">
            <ProgressRing percent={readiness} sublabel="Readiness" />
            <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <p>Computed strictly from your completed CampusIQ practice & study plan items.</p>
              <VerificationBadge status="demo" label="Not an official SPR/CRR/CRS score" />
            </div>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 lg:col-span-8 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Institutional Growth Metrics (SPR, CRR, CRS & Skill Passport)
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {configs.map((cfg) => (
              <div key={cfg.id} className="rounded-xl border border-slate-200/80 p-4 space-y-2 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{cfg.title}</span>
                  <VerificationBadge
                    status={cfg.verification_status === 'verified' ? 'verified' : 'needs_verification'}
                  />
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {cfg.official_definition}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Award className="h-4 w-4 text-violet-500" /> Skill Passport Guidance
          </div>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <li>• Maintain verifiable GitHub repositories with clear READMEs and live demos for every major project.</li>
            <li>• Document problem-solving milestones, hackathon prototypes, and completed technical certifications honestly.</li>
            <li>• Pair theoretical coursework with measurable practical artifacts (APIs, UIs, data pipelines).</li>
          </ul>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Users className="h-4 w-4 text-pink-500" /> Community Participation Guidance
          </div>
          <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
            <li>• Join peer code reviews, study circles, and beginner hackathon mentoring sessions.</li>
            <li>• Share verified study notes and help juniors debug fundamentals rather than sharing assignment answers.</li>
            <li>• Track genuine contributions—official community credit rules appear once published by Admin.</li>
          </ul>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            AI Personal Development Recommendations
          </h2>
          <button
            type="button"
            onClick={generateAdvice}
            disabled={loadingAi}
            className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {loadingAi ? 'Analyzing...' : 'Generate Growth Roadmap'}
          </button>
        </div>
        {aiAdvice && (
          <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-4">
            <MarkdownBlock text={aiAdvice} />
          </div>
        )}
      </div>
        </>
      )}
    </div>
  );
};
