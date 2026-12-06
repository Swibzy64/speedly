import React from 'react';
import { ArrowDown, ArrowUp, Activity, Waves } from 'lucide-react';
import type { SpeedUnit } from '../../types/settings';
import type { LiveTestState } from '../../types/speedtest';
import { formatMs, formatSpeedWithUnit } from '../../utils/format';

interface LiveMetricsGridProps {
  state: LiveTestState;
  unit: SpeedUnit;
  compact?: boolean;
}

export const LiveMetricsGrid: React.FC<LiveMetricsGridProps> = ({ state, unit, compact = false }) => {
  const dlDisplay = state.result ? state.result.download.finalMbps : state.downloadMbps;
  const ulDisplay = state.result ? state.result.upload.finalMbps : state.uploadMbps;
  const pingDisplay = state.result ? state.result.latency.idleMs : state.pingIdleMs;
  const jitterDisplay = state.result ? state.result.latency.jitterAvgMs : state.jitterAvgMs;

  const cards = [
    {
      label: 'Download',
      value: formatSpeedWithUnit(dlDisplay, unit),
      sub:
        state.downloadMaxMbps !== null
          ? `Peak ${formatSpeedWithUnit(state.downloadMaxMbps, unit)}`
          : 'Sustained throughput',
      icon: ArrowDown,
      accent: 'text-cyan-400 border-cyan-400/25 bg-cyan-400/10',
    },
    {
      label: 'Upload',
      value: formatSpeedWithUnit(ulDisplay, unit),
      sub:
        state.uploadMaxMbps !== null
          ? `Peak ${formatSpeedWithUnit(state.uploadMaxMbps, unit)}`
          : 'Sustained upstream',
      icon: ArrowUp,
      accent: 'text-violet-400 border-violet-400/25 bg-violet-400/10',
    },
    {
      label: 'Idle Ping',
      value: formatMs(pingDisplay),
      sub:
        state.pingDownloadLoadedMs !== null
          ? `Loaded DL ${formatMs(state.pingDownloadLoadedMs)}`
          : 'HTTP RTT baseline',
      icon: Activity,
      accent: 'text-sky-400 border-sky-400/25 bg-sky-400/10',
    },
    {
      label: 'Jitter',
      value: formatMs(jitterDisplay),
      sub:
        state.jitterMaxMs !== null
          ? `Max ${formatMs(state.jitterMaxMs)}`
          : 'Consecutive RTT delta',
      icon: Waves,
      accent: 'text-emerald-400 border-emerald-400/25 bg-emerald-400/10',
    },
  ];

  return (
    <div
      className={
        compact
          ? 'grid grid-cols-1 gap-3 sm:grid-cols-2'
          : 'grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4'
      }
    >
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div key={c.label} className="surface-card rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {c.label}
              </span>
              <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${c.accent}`}>
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {c.value}
            </div>
            <div className="mt-1 text-xs text-[var(--text-secondary)]">{c.sub}</div>
          </div>
        );
      })}
    </div>
  );
};
