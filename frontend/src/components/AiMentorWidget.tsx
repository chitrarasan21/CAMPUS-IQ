import React, { useState } from 'react';
import { Bot, Maximize2, Send, Sparkles, X } from 'lucide-react';
import { apiRequest } from '../api';
import { ChatMessage, ModuleId } from '../types';
import { MarkdownBlock } from './MarkdownBlock';

interface AiMentorWidgetProps {
  activeModule: ModuleId;
  onOpenFullMentor: () => void;
}

export const AiMentorWidget: React.FC<AiMentorWidgetProps> = ({
  activeModule,
  onOpenFullMentor,
}) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      context_module: activeModule,
      role: 'assistant',
      content:
        "Hi! I'm **CampusIQ AI Mentor**. Ask me about QPA preparation, Growth Card metrics, Hackathons, CAT/MAT tracks, or what to learn next. I prioritize verified college docs and flag anything needing official verification.",
    },
  ]);

  const sendMessage = async (text?: string) => {
    const query = (text ?? input).trim();
    if (!query || sending) return;
    setInput('');
    setMessages((prev) => [...prev, { context_module: activeModule, role: 'user', content: query }]);
    setSending(true);
    try {
      const res = await apiRequest<any>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: query, context_module: activeModule }),
      });
      setMessages((prev) => [
        ...prev,
        {
          context_module: activeModule,
          role: 'assistant',
          content: res.content,
          citations: res.citations,
          ai_mode: res.ai_mode,
        },
      ]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          context_module: activeModule,
          role: 'assistant',
          content: `Unable to reach AI Mentor: ${err.message}`,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="brand-gradient flex items-center gap-2.5 rounded-full px-4 py-3 text-sm font-semibold text-white shadow-2xl shadow-violet-600/35 transition hover:scale-105"
        >
          <Sparkles className="h-4 w-4" />
          <span>AI Mentor</span>
        </button>
      ) : (
        <div className="glass-card flex h-[480px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl shadow-2xl">
          <div className="brand-gradient flex items-center justify-between px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              <div>
                <div className="text-sm font-bold leading-tight">AI Personal Mentor</div>
                <div className="text-[11px] opacity-85">Context: {activeModule.toUpperCase()}</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="Open full AI Mentor workspace"
                onClick={() => {
                  setOpen(false);
                  onOpenFullMentor();
                }}
                className="rounded-lg p-1.5 hover:bg-white/20"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`rounded-xl p-3 text-xs ${
                  m.role === 'user'
                    ? 'ml-8 bg-violet-600 text-white'
                    : 'mr-4 border border-slate-200 bg-white/80 dark:border-slate-800 dark:bg-slate-900/90'
                }`}
              >
                {m.role === 'user' ? (
                  <p>{m.content}</p>
                ) : (
                  <div className="space-y-2">
                    <MarkdownBlock text={m.content} />
                    {m.citations && m.citations.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {m.citations.map((c, ci) => (
                          <span
                            key={ci}
                            className="rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-medium text-violet-700 dark:text-violet-300"
                          >
                            Source: {c.title}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="mr-8 rounded-xl border border-slate-200 p-3 text-xs text-slate-500 dark:border-slate-800">
                Retrieving verified docs & thinking...
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 p-2.5 dark:border-slate-800">
            <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
              {[
                'How do I prepare for QPA?',
                'What should I learn next?',
                'How can I earn more coins legitimately?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  className="shrink-0 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[10px] font-medium text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex items-center gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask CampusIQ Mentor..."
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                className="brand-gradient rounded-xl p-2 text-white disabled:opacity-40"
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
