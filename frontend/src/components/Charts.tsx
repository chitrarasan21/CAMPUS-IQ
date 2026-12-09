import React from 'react';

export const ProgressRing: React.FC<{
  percent: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}> = ({ percent, size = 112, strokeWidth = 10, label, sublabel }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="campusiqRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#ec4899" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#campusiqRingGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          {label ?? `${Math.round(clamped)}%`}
        </span>
        {sublabel && (
          <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

export const TrackAccuracyChart: React.FC<{
  byTrack: Record<string, { total: number; correct: number; accuracy: number }>;
}> = ({ byTrack }) => {
  const tracks = ['qpa', 'cat', 'mat', 'coe'];
  return (
    <div className="space-y-3">
      {tracks.map((tr) => {
        const stat = byTrack[tr];
        const acc = stat ? stat.accuracy : 0;
        const attempts = stat ? stat.total : 0;
        return (
          <div key={tr} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                {tr}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {attempts > 0 ? `${acc}% (${stat.correct}/${attempts})` : 'No attempts yet'}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-pink-500 transition-all duration-500"
                style={{ width: `${Math.max(attempts > 0 ? 6 : 0, acc)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
