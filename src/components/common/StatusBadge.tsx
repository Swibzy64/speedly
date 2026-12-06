import React from 'react';

export type BadgeTone = 'cyan' | 'violet' | 'emerald' | 'amber' | 'rose' | 'slate';

const TONE_CLASSES: Record<BadgeTone, string> = {
  cyan: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300 light:text-cyan-800',
  violet: 'border-violet-500/35 bg-violet-500/10 text-violet-300 light:text-violet-800',
  emerald: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 light:text-emerald-800',
  amber: 'border-amber-500/35 bg-amber-500/10 text-amber-300 light:text-amber-800',
  rose: 'border-rose-500/35 bg-rose-500/10 text-rose-300 light:text-rose-800',
  slate: 'border-slate-500/30 bg-slate-500/10 text-[var(--text-secondary)]',
};

interface StatusBadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  dot?: boolean;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  tone = 'slate',
  children,
  dot = false,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]} ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
};
