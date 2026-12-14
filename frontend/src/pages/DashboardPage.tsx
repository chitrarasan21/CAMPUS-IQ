import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Coins,
  Cpu,
  Flame,
  Layers,
  Play,
  Rocket,
  Sparkles,
  Target,
  TrendingUp,
  Video,
} from 'lucide-react';
import { apiRequest } from '../api';
import { ModuleId } from '../types';
import { ProgressRing, TrackAccuracyChart } from '../components/Charts';
import { VerificationBadge } from '../components/VerificationBadge';

interface DashboardPageProps {
  onNavigate: (mod: ModuleId) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onNavigate }) => {
  const [data, setData] = useState<any>(null);
  const [videoSummary, setVideoSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest('/dashboard'),
      apiRequest('/videos/progress/summary').catch(() => null),
    ])
      .then(([dash, vidSum]) => {
        setData(dash);
        setVideoSummary(vidSum);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card h-32 animate-pulse rounded-2xl" />
        ))}
      </div>
    );
  }

  const { user, analytics, qpa_progress, growth_overview, coin_status } = data;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="glass-card relative overflow-hidden rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-700 dark:text-violet-300">
                Rathinam Technical Campus · {user.academic_year} ({user.current_semester})
              </span>
              <VerificationBadge status="verified" label={data.ai_mode} />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
              Welcome back, {user.full_name}
            </h1>
            <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-300">
              {data.ai_insight_summary}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('mentor')}
              className="brand-gradient inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-violet-600/25"
            >
              <Sparkles className="h-4 w-4" /> Ask AI Mentor
            </button>
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800/70"
            >
              Edit Profile
            </button>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Academic Practice</span>
            <Target className="h-4 w-4 text-violet-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {analytics.overall_accuracy}%
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {analytics.total_attempts} questions · {analytics.mock_count} mock tests
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>QPA Prep Progress</span>
            <Flame className="h-4 w-4 text-pink-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {qpa_progress.percent}%
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Simulated practice readiness ({qpa_progress.attempts} attempts)
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Growth Readiness</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {growth_overview.practice_readiness_index}%
          </div>
          <p className="text-xs text-amber-600 dark:text-amber-300">
            SPR/CRR/CRS: {growth_overview.verified_institutional_metrics}/{growth_overview.total_institutional_metrics} verified
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Coins & Rewards</span>
            <Coins className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-lg font-extrabold text-slate-900 dark:text-white">
            {coin_status.balance_display}
          </div>
          <VerificationBadge
            status={coin_status.verified ? 'verified' : 'needs_verification'}
            label={coin_status.verified ? 'Official Policy Active' : 'No Invented Coins'}
          />
        </div>
      </div>

      {/* Progress & AI Daily Recommendations */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="glass-card rounded-2xl p-5 lg:col-span-5 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Learning & Track Progress
            </h2>
            <VerificationBadge status="demo" label="Live DB Stats" />
          </div>
          <div className="flex items-center gap-5">
            <ProgressRing
              percent={analytics.study_completion_percent}
              sublabel="Study Plan"
            />
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-slate-900 dark:text-white">
                {analytics.study_items_completed} of {analytics.study_items_total} planned tasks done
              </div>
              <p className="text-slate-500 dark:text-slate-400">
                Average Simulated Mock: <strong className="text-slate-800 dark:text-slate-200">{analytics.avg_mock_score}%</strong>
              </p>
              {analytics.weak_topics.length > 0 && (
                <p className="text-amber-600 dark:text-amber-300">
                  Weakest focus: {analytics.weak_topics[0].topic} ({analytics.weak_topics[0].accuracy}%)
                </p>
              )}
            </div>
          </div>
          <TrackAccuracyChart byTrack={analytics.by_track} />
        </div>

        <div className="glass-card rounded-2xl p-5 lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-pink-500" />
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                AI-Generated Daily Recommendations
              </h2>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {data.ai_daily_recommendations.map((rec: any, idx: number) => (
              <div
                key={idx}
                className="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white/60 p-4 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{rec.title}</h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{rec.reason}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(rec.target_module as ModuleId)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-pink-500 dark:text-violet-300"
                >
                  {rec.action_label} <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Access to All 8 Core Modules */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Quick Access — Core CampusIQ Ecosystem
          </h2>
          <span className="text-xs text-slate-500">8 Core Modules + Resources</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { id: 'qpa', name: '01 · My QPA', sub: 'Portal concepts, practice & mocks', icon: Layers },
            { id: 'growth_card', name: '02 · Growth Card', sub: 'Readiness, SPR/CRR/CRS status', icon: TrendingUp },
            { id: 'coe_growth', name: '03 · COE Growth', sub: 'Configurable COE activities', icon: Cpu },
            { id: 'hackathon', name: '04 · Hackathon Hub', sub: 'AI ideas, scoping & pitching', icon: Rocket },
            { id: 'coins', name: '05 · Coins & Rewards', sub: 'Verified policy & activity log', icon: Coins },
            { id: 'mentor', name: '06 · AI Mentor', sub: 'RAG Q&A, doubts & summarizer', icon: Sparkles },
            { id: 'cat', name: '07 · CAT Track', sub: 'Independent institutional track', icon: Target },
            { id: 'mat', name: '08 · MAT Track', sub: 'Separate institutional track', icon: BookOpen },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onNavigate(m.id as ModuleId)}
              className="group flex items-start gap-3 rounded-xl border border-slate-200/80 bg-white/60 p-3.5 text-left transition hover:border-violet-500/50 dark:border-slate-800 dark:bg-slate-900/60"
            >
              <div className="rounded-lg bg-violet-500/15 p-2 text-violet-600 group-hover:bg-pink-500/20 group-hover:text-pink-500 dark:text-violet-300">
                <m.icon className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">{m.name}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{m.sub}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Continue Learning & Module Video Progress */}
      {videoSummary && (
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Video className="h-5 w-5 text-violet-500" />
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Continue Learning · Module Video Progress
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {videoSummary.completed_videos} of {videoSummary.total_videos} module videos completed ({videoSummary.completion_percent}%)
                </p>
              </div>
            </div>
            {videoSummary.continue_learning && (
              <button
                type="button"
                onClick={() => onNavigate(videoSummary.continue_learning.module_id as ModuleId)}
                className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow"
              >
                <Play className="h-3.5 w-3.5" />
                Resume: {videoSummary.continue_learning.title}
              </button>
            )}
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {(videoSummary.by_module || []).map((m: any) => (
              <button
                key={m.module_id}
                type="button"
                onClick={() => onNavigate(m.module_id as ModuleId)}
                className="rounded-xl border border-slate-200/80 bg-white/60 p-3 text-left transition hover:border-violet-500/50 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                  <span className="truncate">{m.module_label}</span>
                  <span className="font-mono text-violet-600 dark:text-violet-300">
                    {m.completion_percent}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="brand-gradient h-full rounded-full"
                    style={{ width: `${Math.min(100, m.completion_percent)}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    {m.completed_videos}/{m.total_videos} done
                  </span>
                  {m.completion_percent === 100 && m.total_videos > 0 && (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bottom 3-Column Row: Upcoming, Achievements, Announcements */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <CalendarClock className="h-4 w-4 text-violet-500" /> Upcoming Activities
          </div>
          {data.upcoming_activities.slice(0, 5).map((act: any, idx: number) => (
            <div
              key={idx}
              className="flex items-center justify-between rounded-xl border border-slate-200/70 px-3 py-2 text-xs dark:border-slate-800"
            >
              <div className="min-w-0 pr-2">
                <div className="truncate font-semibold text-slate-800 dark:text-slate-200">{act.title}</div>
                <div className="text-[11px] uppercase text-slate-500">
                  {act.track} · {act.date}
                </div>
              </div>
              <span className="shrink-0 rounded bg-slate-200/70 px-2 py-0.5 text-[10px] capitalize dark:bg-slate-800">
                {act.status}
              </span>
            </div>
          ))}
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Award className="h-4 w-4 text-pink-500" /> Recent Practice & Achievements
          </div>
          {data.recent_achievements.length === 0 ? (
            <p className="text-xs text-slate-500">Complete a mock assessment in QPA, CAT, or MAT to log achievements.</p>
          ) : (
            data.recent_achievements.map((ach: any, idx: number) => (
              <div
                key={idx}
                className="flex items-center justify-between rounded-xl border border-slate-200/70 px-3 py-2 text-xs dark:border-slate-800"
              >
                <span className="truncate font-medium text-slate-800 dark:text-slate-200">{ach.title}</span>
                <span className="font-mono font-bold text-emerald-500">{ach.score_percent}%</span>
              </div>
            ))
          )}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => onNavigate('resources')}
              className="text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
            >
              Browse Recommended Learning Resources →
            </button>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
            <Bell className="h-4 w-4 text-amber-500" /> Institutional Announcements
          </div>
          {data.announcements.map((a: any) => (
            <div
              key={a.id}
              className="rounded-xl border border-slate-200/70 bg-white/50 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/50"
            >
              <div className="font-bold text-slate-900 dark:text-white">{a.title}</div>
              <p className="mt-1 text-slate-600 dark:text-slate-400">{a.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
