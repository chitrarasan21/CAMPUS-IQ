import React from 'react';

/** Lightweight safe markdown renderer for AI responses & summaries */
export const MarkdownBlock: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split('\n');

  const formatInline = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*|_[^_]+_|`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={idx} className="font-semibold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('_') && part.endsWith('_')) {
        return <em key={idx} className="italic text-slate-500 dark:text-slate-400">{part.slice(1, -1)}</em>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={idx} className="rounded bg-slate-200/80 px-1.5 py-0.5 text-xs font-mono text-violet-700 dark:bg-slate-800 dark:text-pink-300">
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
      {lines.map((raw, i) => {
        const line = raw.trim();
        if (!line) return <div key={i} className="h-1" />;
        if (line.startsWith('### ')) {
          return <h4 key={i} className="pt-2 text-sm font-bold text-violet-700 dark:text-violet-300">{formatInline(line.slice(4))}</h4>;
        }
        if (line.startsWith('## ')) {
          return <h3 key={i} className="pt-2 text-base font-bold text-slate-900 dark:text-white">{formatInline(line.slice(3))}</h3>;
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-pink-500" />
              <span>{formatInline(line.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{formatInline(line)}</p>;
      })}
    </div>
  );
};
