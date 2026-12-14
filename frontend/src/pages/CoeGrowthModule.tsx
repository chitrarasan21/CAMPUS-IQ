import React, { useEffect, useState } from 'react';
import { Cpu, Sparkles } from 'lucide-react';
import { apiRequest } from '../api';
import { InstitutionalConfigItem } from '../types';
import { VerificationBadge } from '../components/VerificationBadge';
import { PracticeRunner } from '../components/PracticeRunner';
import { MarkdownBlock } from '../components/MarkdownBlock';
import { ModuleVideoCentre } from '../components/ModuleVideoCentre';

export const CoeGrowthModule: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [tab, setTab] = useState<'overview' | 'videos'>('overview');
  const [plan, setPlan] = useState('');
  const [loadingPlan, setLoadingPlan] = useState(false);

  const load = () => {
    apiRequest('/modules/coe_growth').then(setOverview);
  };

  useEffect(() => {
    load();
  }, []);

  const generateCoePlan = async () => {
    setLoadingPlan(true);
    try {
      const res = await apiRequest<{ plan_markdown: string }>('/ai/learning-plan', {
        method: 'POST',
        body: JSON.stringify({ track: 'coe', hours_per_week: 6 }),
      });
      setPlan(res.plan_markdown);
    } finally {
      setLoadingPlan(false);
    }
  };

  const configs: InstitutionalConfigItem[] = overview?.configs || [];

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="brand-gradient rounded-2xl p-3 text-white">
              <Cpu className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Module 03 · COE Growth
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configurable Center of Excellence tracks, applied engineering practice & AI recommendations.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <VerificationBadge status="needs_verification" label="Admin-Configurable Module" />
            <div className="flex gap-2 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900/80">
              {[
                { id: 'overview', label: 'Framework & Practice' },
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
          moduleId="coe_growth"
          moduleTitle="Module 03 · COE Growth"
          onNavigateAction={(action) => {
            if (action === 'overview' || action === 'practice') setTab('overview');
          }}
        />
      ) : (
        <>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            COE Framework & Official Rules
          </h2>
          {configs.map((cfg) => (
            <div key={cfg.id} className="rounded-xl border border-slate-200/80 p-4 space-y-2 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-white">{cfg.title}</span>
                <VerificationBadge
                  status={cfg.verification_status === 'verified' ? 'verified' : 'needs_verification'}
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{cfg.official_definition}</p>
              {Array.isArray(cfg.metadata?.configurable_tracks) && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {cfg.metadata.configurable_tracks.map((tr: string) => (
                    <span
                      key={tr}
                      className="rounded-lg bg-violet-500/15 px-2.5 py-1 text-[11px] font-medium text-violet-700 dark:text-violet-300"
                    >
                      {tr}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              AI COE Skill Development Roadmap
            </h2>
            <button
              type="button"
              onClick={generateCoePlan}
              disabled={loadingPlan}
              className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {loadingPlan ? 'Generating...' : 'Generate Plan'}
            </button>
          </div>
          {plan ? (
            <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-3.5">
              <MarkdownBlock text={plan} />
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generate a personalized COE preparation roadmap aligned with your academic year and career goals. Administrators can customize official COE criteria anytime from the Admin Dashboard.
            </p>
          )}
        </div>
      </div>

      <PracticeRunner track="coe" trackLabel="COE Growth" onAttemptSaved={load} />
        </>
      )}
    </div>
  );
};
