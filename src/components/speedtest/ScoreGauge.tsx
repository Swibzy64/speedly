import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Info } from 'lucide-react';
import type { SpeedlyScoreBreakdown } from '../../types/speedtest';

interface ScoreGaugeProps {
  score: SpeedlyScoreBreakdown | null;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({ score }) => {
  const [showFormula, setShowFormula] = useState(false);

  if (!score) {
    return (
      <div className="surface-card rounded-2xl p-6">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
              Speedly Score Not Assigned
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Insufficient telemetry samples exist to compute a reliable 0–100 Speedly Score. Complete a full download,
              upload, and latency measurement cycle to generate a score.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - score.overall / 100);

  const categories = [
    { label: 'Download (30%)', value: score.download, color: 'bg-cyan-400' },
    { label: 'Upload (20%)', value: score.upload, color: 'bg-violet-400' },
    { label: 'Latency (25%)', value: score.latency, color: 'bg-sky-400' },
    { label: 'Stability (25%)', value: score.stability, color: 'bg-emerald-400' },
  ];

  return (
    <div className="surface-card rounded-2xl p-6">
      <div className="flex flex-col gap-6 md:flex-row md:items-center">
        {/* Ring */}
        <div className="flex items-center gap-5">
          <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
            <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="currentColor"
                className="text-slate-800 [.light_&]:text-slate-200"
                strokeWidth="10"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="url(#scoreGrad)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
              <defs>
                <linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#22D3EE" />
                  <stop offset="100%" stopColor="#A855F7" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-3xl font-bold tabular-nums text-[var(--text-primary)]">
                {score.overall}
              </span>
              <span className="text-[11px] font-medium text-[var(--text-secondary)]">/ 100</span>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">Speedly Score</div>
            <div className="mt-1 font-display text-2xl font-bold text-[var(--text-primary)]">{score.rating}</div>
            <p className="mt-1 max-w-xs text-xs text-[var(--text-secondary)]">{score.methodology.weights}</p>
          </div>
        </div>

        {/* Category breakdown */}
        <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
          {categories.map((cat) => (
            <div key={cat.label} className="surface-elevated rounded-xl p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">{cat.label}</span>
                <span className="font-mono font-semibold tabular-nums text-[var(--text-primary)]">{cat.value}/100</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800 [.light_&]:bg-slate-200">
                <div className={`h-full rounded-full ${cat.color}`} style={{ width: `${cat.value}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Transparent scoring formula drawer */}
      <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
        <button
          type="button"
          onClick={() => setShowFormula((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:underline focus:outline-none"
        >
          {showFormula ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          {showFormula ? 'Hide scoring methodology' : 'Inspect transparent scoring formulas'}
        </button>

        {showFormula && (
          <dl className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-[var(--bg-elevated)] p-3.5 text-xs text-[var(--text-secondary)] md:grid-cols-2">
            <div>
              <dt className="font-semibold text-[var(--text-primary)]">Download Score</dt>
              <dd className="mt-0.5 font-mono text-[11px]">{score.methodology.downloadFormula}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--text-primary)]">Upload Score</dt>
              <dd className="mt-0.5 font-mono text-[11px]">{score.methodology.uploadFormula}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--text-primary)]">Latency Score</dt>
              <dd className="mt-0.5 font-mono text-[11px]">{score.methodology.latencyFormula}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--text-primary)]">Stability Score</dt>
              <dd className="mt-0.5 font-mono text-[11px]">{score.methodology.stabilityFormula}</dd>
            </div>
          </dl>
        )}
      </div>
    </div>
  );
};
