import React, { useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  FileText,
  HelpCircle,
  Send,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import { apiRequest } from '../api';
import { ChatMessage } from '../types';
import { MarkdownBlock } from '../components/MarkdownBlock';
import { VerificationBadge } from '../components/VerificationBadge';
import { ModuleVideoCentre } from '../components/ModuleVideoCentre';

export const AiMentorModule: React.FC = () => {
  const [tab, setTab] = useState<'chat' | 'videos' | 'doubt' | 'summarizer' | 'insights'>('chat');
  const [aiStatus, setAiStatus] = useState<any>(null);

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  // Doubt solver
  const [doubtTopic, setDoubtTopic] = useState('Algorithms & Complexity');
  const [doubtText, setDoubtText] = useState('');
  const [doubtReply, setDoubtReply] = useState('');
  const [doubtLoading, setDoubtLoading] = useState(false);

  // Document summarizer
  const [docTitle, setDocTitle] = useState('Campus Circular / Study Notes');
  const [docBody, setDocBody] = useState('');
  const [docSummary, setDocSummary] = useState('');
  const [sumLoading, setSumLoading] = useState(false);

  // Insights & weakness detection
  const [insights, setInsights] = useState<any>(null);
  const [planMd, setPlanMd] = useState('');

  useEffect(() => {
    apiRequest('/ai/status').then(setAiStatus);
    apiRequest<ChatMessage[]>('/ai/chat/history').then(setMessages);
    apiRequest('/ai/performance-analysis').then(setInsights);
  }, []);

  const sendChat = async (text?: string) => {
    const q = (text ?? input).trim();
    if (!q || sending) return;
    setInput('');
    setMessages((prev) => [...prev, { context_module: 'general', role: 'user', content: q }]);
    setSending(true);
    try {
      const res = await apiRequest<any>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: q, context_module: 'general' }),
      });
      setMessages((prev) => [
        ...prev,
        {
          id: res.id,
          context_module: 'general',
          role: 'assistant',
          content: res.content,
          citations: res.citations,
          unverified_topics: res.unverified_topics,
          ai_mode: res.ai_mode,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const clearHistory = async () => {
    await apiRequest('/ai/chat/history', { method: 'DELETE' });
    setMessages([]);
  };

  const handleSolveDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doubtText.trim()) return;
    setDoubtLoading(true);
    try {
      const res = await apiRequest<{ explanation: string }>('/ai/doubt-solver', {
        method: 'POST',
        body: JSON.stringify({ topic: doubtTopic, doubt: doubtText }),
      });
      setDoubtReply(res.explanation);
    } finally {
      setDoubtLoading(false);
    }
  };

  const handleSummarize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docBody.trim()) return;
    setSumLoading(true);
    try {
      const res = await apiRequest<{ summary: string }>('/ai/summarize', {
        method: 'POST',
        body: JSON.stringify({ title: docTitle, content: docBody }),
      });
      setDocSummary(res.summary);
    } finally {
      setSumLoading(false);
    }
  };

  const handleGenerateMasterPlan = async () => {
    const res = await apiRequest<{ plan_markdown: string }>('/ai/learning-plan', {
      method: 'POST',
      body: JSON.stringify({ track: 'general', hours_per_week: 10 }),
    });
    setPlanMd(res.plan_markdown);
  };

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-3xl p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="brand-gradient rounded-2xl p-3 text-white">
              <Bot className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                Module 06 · AI Personal Mentor & Intelligence Suite
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                RAG-grounded institutional Q&A, Doubt Solver, Document Summarizer, Weakness Detection & Learning Plans.
              </p>
            </div>
          </div>
          {aiStatus && (
            <VerificationBadge
              status={aiStatus.configured ? 'verified' : 'demo'}
              label={aiStatus.mode_label}
            />
          )}
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {[
            { id: 'chat', label: 'Conversational RAG Mentor', icon: Sparkles },
            { id: 'videos', label: 'Video Learning Centre', icon: Video },
            { id: 'doubt', label: 'AI Doubt Solver', icon: HelpCircle },
            { id: 'summarizer', label: 'AI Document Summarizer', icon: FileText },
            { id: 'insights', label: 'Weakness & Progress Insights', icon: Activity },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? 'brand-gradient text-white shadow'
                  : 'border border-slate-200 bg-white/60 text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300'
              }`}
            >
              <t.icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'chat' && (
        <div className="glass-card flex h-[560px] flex-col overflow-hidden rounded-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 dark:border-slate-800">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Prioritizes Admin-verified documents · Flags unverified college policies
            </span>
            <button
              type="button"
              onClick={clearHistory}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-500"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear History
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-5">
            {messages.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-700">
                Ask any academic, career, or campus-system question below to get started.
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-3xl rounded-2xl p-4 text-xs ${
                  m.role === 'user'
                    ? 'ml-auto bg-violet-600 text-white'
                    : 'border border-slate-200 bg-white/75 dark:border-slate-800 dark:bg-slate-900/80'
                }`}
              >
                {m.role === 'user' ? (
                  <p>{m.content}</p>
                ) : (
                  <div className="space-y-2.5">
                    <MarkdownBlock text={m.content} />
                    {m.citations && m.citations.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {m.citations.map((c, idx) => (
                          <span
                            key={idx}
                            className="rounded-md bg-violet-500/15 px-2 py-0.5 text-[10px] font-medium text-violet-700 dark:text-violet-300"
                          >
                            Cited: {c.title} ({c.source_label})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            {sending && <div className="text-xs text-slate-500">Searching verified knowledge base...</div>}
          </div>

          <div className="border-t border-slate-200 p-3.5 dark:border-slate-800">
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {[
                'How do I prepare for QPA?',
                'What is COE Growth?',
                'How do I participate in hackathons?',
                'How can I improve my growth score?',
                'How can I earn more coins legitimately?',
                'What should I learn next?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendChat(q)}
                  className="rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-[11px] font-medium text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendChat();
              }}
              className="flex gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about QPA, Growth Card, COE, CAT/MAT, Hackathons, or study concepts..."
                className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="brand-gradient inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
              >
                <Send className="h-4 w-4" /> Send
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'videos' && (
        <ModuleVideoCentre
          moduleId="mentor"
          moduleTitle="Module 06 · AI Personal Mentor"
          onNavigateAction={(action) => {
            if (
              action === 'chat' ||
              action === 'doubt' ||
              action === 'summarizer' ||
              action === 'insights'
            ) {
              setTab(action);
            }
          }}
        />
      )}

      {tab === 'doubt' && (
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">AI Technical & Academic Doubt Solver</h2>
          <form onSubmit={handleSolveDoubt} className="space-y-3">
            <input
              value={doubtTopic}
              onChange={(e) => setDoubtTopic(e.target.value)}
              placeholder="Topic (e.g., SQL HAVING vs WHERE, Binary Search, Recursion)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <textarea
              rows={4}
              value={doubtText}
              onChange={(e) => setDoubtText(e.target.value)}
              placeholder="Paste the concept or problem you're stuck on..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="submit"
              disabled={doubtLoading || !doubtText.trim()}
              className="brand-gradient rounded-xl px-5 py-2.5 text-xs font-semibold text-white"
            >
              {doubtLoading ? 'Solving...' : 'Explain Step-by-Step'}
            </button>
          </form>
          {doubtReply && (
            <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-4">
              <MarkdownBlock text={doubtReply} />
            </div>
          )}
        </div>
      )}

      {tab === 'summarizer' && (
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">AI Document & Circular Summarizer</h2>
          <form onSubmit={handleSummarize} className="space-y-3">
            <input
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              placeholder="Document Title"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <textarea
              rows={5}
              value={docBody}
              onChange={(e) => setDocBody(e.target.value)}
              placeholder="Paste college circular text, syllabus notes, or lecture summary..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="submit"
              disabled={sumLoading || !docBody.trim()}
              className="brand-gradient rounded-xl px-5 py-2.5 text-xs font-semibold text-white"
            >
              {sumLoading ? 'Summarizing...' : 'Summarize Document'}
            </button>
          </form>
          {docSummary && (
            <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-4">
              <MarkdownBlock text={docSummary} />
            </div>
          )}
        </div>
      )}

      {tab === 'insights' && insights && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              AI Weakness Detection & Progress Insights
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">{insights.insight_summary}</p>
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase text-amber-500">Detected Weak Areas (&lt; 70%)</div>
              {insights.analytics.weak_topics.length === 0 ? (
                <p className="text-xs text-slate-500">No weak areas flagged yet—keep practicing across tracks!</p>
              ) : (
                insights.analytics.weak_topics.map((w: any) => (
                  <div key={`${w.track}-${w.topic}`} className="flex justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs">
                    <span className="font-semibold">{w.track.toUpperCase()} · {w.topic}</span>
                    <span className="font-mono font-bold text-amber-500">{w.accuracy}%</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">AI Master Learning Plan</h2>
              <button
                type="button"
                onClick={handleGenerateMasterPlan}
                className="brand-gradient rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
              >
                Generate Plan
              </button>
            </div>
            {planMd ? (
              <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-4">
                <MarkdownBlock text={planMd} />
              </div>
            ) : (
              <p className="text-xs text-slate-500">Click Generate Plan to create a cross-module weekly roadmap.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
