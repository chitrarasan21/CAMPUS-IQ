import React, { useEffect, useState } from 'react';
import { Bot, BookmarkPlus, Calendar, ExternalLink, Rocket, Send, Sparkles, Trash2, Users } from 'lucide-react';
import { apiRequest } from '../api';
import { HackathonEvent, HackathonProjectPlan } from '../types';
import { VerificationBadge } from '../components/VerificationBadge';
import { MarkdownBlock } from '../components/MarkdownBlock';
import { ModuleVideoCentre } from '../components/ModuleVideoCentre';

export const HackathonHubModule: React.FC = () => {
  const [events, setEvents] = useState<HackathonEvent[]>([]);
  const [plans, setPlans] = useState<HackathonProjectPlan[]>([]);
  const [tab, setTab] = useState<'guide' | 'videos' | 'ideas' | 'mentor'>('guide');

  // Idea generator
  const [theme, setTheme] = useState('AI for Student Productivity & Accessibility');
  const [teamSize, setTeamSize] = useState(3);
  const [skillFocus, setSkillFocus] = useState('React + FastAPI + AI');
  const [ideas, setIdeas] = useState<any[]>([]);
  const [generating, setGenerating] = useState(false);

  // Hackathon Mentor chat
  const [mentorInput, setMentorInput] = useState('');
  const [mentorMessages, setMentorMessages] = useState<{ role: 'user' | 'assistant'; text: string }[]>([
    {
      role: 'assistant',
      text: "Welcome to the **AI Hackathon Mentor**! Ask me how to scope a 24-hour MVP, pick a stack, divide team roles, or craft a winning 3-minute pitch.",
    },
  ]);
  const [mentorLoading, setMentorLoading] = useState(false);

  const loadData = async () => {
    const [ev, pl] = await Promise.all([
      apiRequest<HackathonEvent[]>('/hackathons/events'),
      apiRequest<HackathonProjectPlan[]>('/hackathons/plans'),
    ]);
    setEvents(ev);
    setPlans(pl);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerateIdeas = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await apiRequest<{ ideas: any[] }>('/ai/hackathon-ideas', {
        method: 'POST',
        body: JSON.stringify({ theme, team_size: teamSize, skill_focus: skillFocus }),
      });
      setIdeas(res.ideas || []);
    } finally {
      setGenerating(false);
    }
  };

  const handleSavePlan = async (idea: any) => {
    await apiRequest('/hackathons/plans', {
      method: 'POST',
      body: JSON.stringify({
        title: idea.title,
        problem_statement: idea.problem_statement,
        tech_stack: idea.tech_stack || [],
        milestones: idea.milestones || [],
        pitch_notes: idea.pitch_hook || '',
        ai_generated: true,
      }),
    });
    await loadData();
  };

  const handleDeletePlan = async (id: number) => {
    await apiRequest(`/hackathons/plans/${id}`, { method: 'DELETE' });
    await loadData();
  };

  const askHackathonMentor = async (msg?: string) => {
    const q = (msg ?? mentorInput).trim();
    if (!q || mentorLoading) return;
    setMentorInput('');
    setMentorMessages((prev) => [...prev, { role: 'user', text: q }]);
    setMentorLoading(true);
    try {
      const res = await apiRequest<{ content: string }>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: q, context_module: 'hackathon' }),
      });
      setMentorMessages((prev) => [...prev, { role: 'assistant', text: res.content }]);
    } finally {
      setMentorLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="brand-gradient rounded-2xl p-3 text-white">
              <Rocket className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Module 04 · Hackathon Hub
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Beginner-friendly guide, AI idea generator, milestone planner & Hackathon Mentor chatbot.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900/80">
            {[
              { id: 'guide', label: 'Beginner Guide & Events' },
              { id: 'videos', label: 'Video Learning Centre' },
              { id: 'ideas', label: 'AI Idea Generator & Plans' },
              { id: 'mentor', label: 'AI Hackathon Mentor' },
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

      {tab === 'guide' && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              {
                title: 'What is a Hackathon & Types',
                body: 'A 24–48 hour invention sprint where small teams build a working prototype around a theme. Types include Campus Internal, Industry/Corporate Challenges, Civic/Social Impact, and Open-Source Buildathons.',
              },
              {
                title: 'Team Formation & Roles',
                body: 'Ideal beginner team is 3–4 members: Frontend/UI Builder, Backend/API Integrator, AI/Data/Domain Specialist, and Demo/Pitch Lead. Agree on scope before coding.',
              },
              {
                title: 'Pitching & Prototype Tips',
                body: 'Freeze new features 4 hours before submission. Structure your 3-minute demo: (1) Real Problem, (2) Live Working Flow, (3) Architecture & Tech Choices, (4) Future Impact.',
              },
            ].map((c) => (
              <div key={c.title} className="glass-card rounded-2xl p-5 space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{c.title}</h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">{c.body}</p>
              </div>
            ))}
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Beginner Hackathon Preparation Roadmap (5 Steps)
            </h2>
            <div className="grid gap-3 sm:grid-cols-5">
              {[
                '1. Pick 1 stack you already know 60%',
                '2. Practice Git branching & PR basics',
                '3. Analyze problem statement & user pain',
                '4. Build 1 core working end-to-end flow',
                '5. Rehearse 3-minute live demo + fallback video',
              ].map((step) => (
                <div key={step} className="rounded-xl border border-slate-200/80 p-3 text-xs font-medium text-slate-700 dark:border-slate-800 dark:text-slate-200">
                  {step}
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Upcoming & Featured Hackathons
              </h2>
              <VerificationBadge status="demo" label="Admin-Managed Listings" />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {events.map((ev) => (
                <div key={ev.id} className="rounded-2xl border border-slate-200/80 p-4 space-y-2 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{ev.title}</h3>
                    {ev.is_demo && <VerificationBadge status="demo" label="Demo Event" />}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                    <span>{ev.organizer}</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> Deadline: {ev.deadline}
                    </span>
                    <span className="uppercase font-semibold text-pink-500">{ev.mode}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{ev.description}</p>
                  {ev.registration_url && (
                    <a
                      href={ev.registration_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:underline dark:text-violet-300"
                    >
                      Official Portal / Info <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'videos' && (
        <ModuleVideoCentre
          moduleId="hackathon"
          moduleTitle="Module 04 · Hackathon Hub"
          onNavigateAction={(action) => {
            if (action === 'guide' || action === 'ideas' || action === 'mentor') {
              setTab(action);
            }
          }}
        />
      )}

      {tab === 'ideas' && (
        <div className="space-y-6">
          <form onSubmit={handleGenerateIdeas} className="glass-card rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              AI Hackathon Project Idea & Architecture Generator
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Problem Theme / Track
                </label>
                <input
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Team Size
                </label>
                <select
                  value={teamSize}
                  onChange={(e) => setTeamSize(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Solo Builder' : 'Members'}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Preferred Tech Focus
                </label>
                <input
                  value={skillFocus}
                  onChange={(e) => setSkillFocus(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={generating}
              className="brand-gradient inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-white shadow"
            >
              <Sparkles className="h-4 w-4" />
              {generating ? 'Generating Project Blueprints...' : 'Generate 3 Project Ideas'}
            </button>
          </form>

          {ideas.length > 0 && (
            <div className="grid gap-4 lg:grid-cols-3">
              {ideas.map((idea, idx) => (
                <div key={idx} className="glass-card flex flex-col justify-between rounded-2xl p-5 space-y-3">
                  <div className="space-y-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{idea.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{idea.problem_statement}</p>
                    <div className="flex flex-wrap gap-1">
                      {(idea.tech_stack || []).map((t: string) => (
                        <span key={t} className="rounded bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                          {t}
                        </span>
                      ))}
                    </div>
                    <ul className="space-y-1 pt-1 text-[11px] text-slate-600 dark:text-slate-400">
                      {(idea.milestones || []).map((m: string) => (
                        <li key={m}>• {m}</li>
                      ))}
                    </ul>
                    <p className="rounded-lg bg-pink-500/10 p-2 text-[11px] font-medium text-pink-700 dark:text-pink-300">
                      Pitch Hook: "{idea.pitch_hook}"
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSavePlan(idea)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 py-2 text-xs font-semibold text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" /> Save to My Plans
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="glass-card rounded-2xl p-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Saved Hackathon Project Plans ({plans.length})
            </h2>
            {plans.length === 0 ? (
              <p className="text-xs text-slate-500">Generate an idea above and save it to track milestones.</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {plans.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200/80 p-4 space-y-2 dark:border-slate-800">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">{p.title}</h3>
                      <button
                        type="button"
                        onClick={() => handleDeletePlan(p.id)}
                        className="text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{p.problem_statement}</p>
                    <div className="text-[11px] text-slate-500">
                      Stack: {p.tech_stack.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'mentor' && (
        <div className="glass-card flex h-[500px] flex-col overflow-hidden rounded-2xl">
          <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <Bot className="h-5 w-5 text-pink-500" />
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              AI Hackathon Mentor Chatbot
            </span>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {mentorMessages.map((m, idx) => (
              <div
                key={idx}
                className={`max-w-3xl rounded-2xl p-3.5 text-xs ${
                  m.role === 'user'
                    ? 'ml-auto bg-violet-600 text-white'
                    : 'border border-slate-200 bg-white/70 dark:border-slate-800 dark:bg-slate-900/70'
                }`}
              >
                {m.role === 'user' ? m.text : <MarkdownBlock text={m.text} />}
              </div>
            ))}
          </div>
          <div className="border-t border-slate-200 p-3 dark:border-slate-800">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {[
                'How do I participate in hackathons as a beginner?',
                'How should a 3-person team divide work for 24 hours?',
                'Give me a 3-minute hackathon pitch structure',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => askHackathonMentor(q)}
                  className="rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-[11px] font-medium text-violet-700 dark:text-violet-300"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                askHackathonMentor();
              }}
              className="flex gap-2"
            >
              <input
                value={mentorInput}
                onChange={(e) => setMentorInput(e.target.value)}
                placeholder="Ask the Hackathon Mentor anything..."
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="submit"
                disabled={mentorLoading || !mentorInput.trim()}
                className="brand-gradient rounded-xl px-4 py-2 text-xs font-semibold text-white"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
