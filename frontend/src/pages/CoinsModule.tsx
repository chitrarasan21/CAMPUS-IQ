import React, { useEffect, useState } from 'react';
import { CheckCircle2, Coins, HelpCircle, PlusCircle, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api';
import { InstitutionalConfigItem } from '../types';
import { VerificationBadge } from '../components/VerificationBadge';
import { ModuleVideoCentre } from '../components/ModuleVideoCentre';

export const CoinsModule: React.FC = () => {
  const [overview, setOverview] = useState<any>(null);
  const [tab, setTab] = useState<'overview' | 'videos'>('overview');
  const [activityName, setActivityName] = useState('');
  const [category, setCategory] = useState('academic');
  const [saving, setSaving] = useState(false);

  const load = () => {
    apiRequest('/modules/coins').then(setOverview);
  };

  useEffect(() => {
    load();
  }, []);

  const handleLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityName.trim()) return;
    setSaving(true);
    try {
      await apiRequest('/modules/coins/log', {
        method: 'POST',
        body: JSON.stringify({ activity_name: activityName, category }),
      });
      setActivityName('');
      await load();
    } finally {
      setSaving(false);
    }
  };

  const configs: InstitutionalConfigItem[] = overview?.configs || [];
  const logs = overview?.extra?.reward_logs || [];
  const mainRule = configs[0];
  const isVerified = mainRule?.verification_status === 'verified';

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="brand-gradient rounded-2xl p-3 text-white">
              <Coins className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Module 05 · Coins & Rewards
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Understand official coin rules, legitimate earning strategies & transparent reward tracking.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <VerificationBadge
              status={isVerified ? 'verified' : 'needs_verification'}
              label={isVerified ? 'Official Coin Policy Published' : 'No Invented Coin Values'}
            />
            <div className="flex gap-2 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900/80">
              {[
                { id: 'overview', label: 'Policy & Reward Log' },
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
          moduleId="coins"
          moduleTitle="Module 05 · Coins & Rewards"
          onNavigateAction={(action) => {
            if (action === 'overview') setTab('overview');
          }}
        />
      ) : (
        <>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="glass-card rounded-2xl p-5 lg:col-span-7 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Institutional Coin Policy & Integrity Rules
            </h2>
          </div>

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

          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 space-y-2 text-xs">
            <div className="font-bold text-emerald-800 dark:text-emerald-200">
              Legitimate Ways to Build Eligibility & Value
            </div>
            <ul className="space-y-1 text-emerald-900/90 dark:text-emerald-200/90">
              <li>• Complete genuine QPA/CAT/MAT practice sets and verify concepts before assessments.</li>
              <li>• Participate honestly in approved hackathons, COE workshops, and peer code reviews.</li>
              <li>• Never attempt fake check-ins, automated clicks, or system manipulation—CampusIQ refuses to support workarounds.</li>
            </ul>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5 lg:col-span-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Personal Activity & Reward Log
          </h2>
          <form onSubmit={handleLog} className="space-y-2.5">
            <input
              value={activityName}
              onChange={(e) => setActivityName(e.target.value)}
              placeholder="e.g., Completed DSA workshop / Hackathon sprint"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <div className="flex gap-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="academic">Academic Practice</option>
                <option value="hackathon">Hackathon Participation</option>
                <option value="coe">COE Activity</option>
                <option value="community">Peer Mentorship</option>
              </select>
              <button
                type="submit"
                disabled={saving || !activityName.trim()}
                className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              >
                <PlusCircle className="h-3.5 w-3.5" /> Log Activity
              </button>
            </div>
          </form>

          <div className="space-y-2 pt-2">
            {logs.map((log: any) => (
              <div key={log.id} className="rounded-xl border border-slate-200/70 p-3 text-xs dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">{log.activity_name}</span>
                  {log.is_simulated ? (
                    <VerificationBadge status="demo" label="Simulated" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{log.coins_note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <HelpCircle className="h-4 w-4 text-violet-500" /> Frequently Asked Questions
        </div>
        <div className="grid gap-3 md:grid-cols-3 text-xs">
          <div className="rounded-xl border border-slate-200/70 p-3.5 dark:border-slate-800">
            <div className="font-bold text-slate-900 dark:text-white">Why aren't coin numbers shown yet?</div>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              CampusIQ strictly refuses to invent institutional coin values. Once your college Admin uploads the verified policy, real rules appear here.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/70 p-3.5 dark:border-slate-800">
            <div className="font-bold text-slate-900 dark:text-white">Does CampusIQ connect to my live college wallet?</div>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              No. CampusIQ never scrapes private college portals or requests your institutional login password.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/70 p-3.5 dark:border-slate-800">
            <div className="font-bold text-slate-900 dark:text-white">How do Admins publish official rules?</div>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              Authorized Admins can upload official PDFs/docs and verify the Coins configuration in the Admin Dashboard.
            </p>
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
