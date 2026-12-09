import React from 'react';
import { AlertTriangle, CheckCircle2, FlaskConical } from 'lucide-react';

export const VerificationBadge: React.FC<{
  status: 'verified' | 'needs_verification' | 'demo';
  label?: string;
}> = ({ status, label }) => {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5" />
        {label ?? 'Verified Institutional Info'}
      </span>
    );
  }
  if (status === 'demo') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-xs font-medium text-violet-700 dark:text-violet-300">
        <FlaskConical className="h-3.5 w-3.5" />
        {label ?? 'Demo / Simulated Data'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
      <AlertTriangle className="h-3.5 w-3.5" />
      {label ?? 'Needs Official Verification'}
    </span>
  );
};
