import React, { useMemo } from 'react';
import type { SpeedUnit } from '../../types/settings';
import type { TestPhase } from '../../types/speedtest';
import { formatSpeedValue } from '../../utils/format';

interface SpeedometerProps {
  phase: TestPhase;
  currentSpeedMbps: number;
  progressPct: number;
  unit: SpeedUnit;
  statusMessage: string;
}

// Non-linear scale ticks (in Mbps) for readable dynamic range across 0 to 1000+ Mbps
const SCALE_TICKS = [0, 5, 25, 100, 250, 500, 1000];

function mbpsToRatio(mbps: number): number {
  if (!Number.isFinite(mbps) || mbps <= 0) return 0;
  const maxLog = Math.log10(1000 + 1);
  return Math.min(1, Math.max(0, Math.log10(mbps + 1) / maxLog));
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeClockwiseArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const largeArcFlag = endAngle - startAngle > 180 ? '1' : '0';
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
}

export const Speedometer: React.FC<SpeedometerProps> = ({
  phase,
  currentSpeedMbps,
  progressPct,
  unit,
  statusMessage,
}) => {
  const startAngle = -130;
  const endAngle = 130;
  const sweep = endAngle - startAngle;
  const ratio = mbpsToRatio(currentSpeedMbps);
  const activeAngle = startAngle + ratio * sweep;

  const mainArcPath = useMemo(() => describeClockwiseArc(160, 160, 118, startAngle, endAngle), []);
  const outerArcPath = useMemo(() => describeClockwiseArc(160, 160, 134, startAngle, endAngle), []);

  const needleTip = polarToCartesian(160, 160, 96, activeAngle);
  const isUpload = phase === 'upload';
  const accentColor = isUpload ? '#A855F7' : '#22D3EE';
  const clampedProgress = Math.min(100, Math.max(0, progressPct));
  const activePct = Math.min(100, Math.max(0, ratio * 100));

  const phaseLabel =
    phase === 'idle'
      ? 'READY'
      : phase === 'initializing'
        ? 'CONNECTING'
        : phase === 'ping'
          ? 'LATENCY PROBE'
          : phase === 'download'
            ? 'DOWNLOAD'
            : phase === 'upload'
              ? 'UPLOAD'
              : phase === 'finalizing'
                ? 'ANALYZING'
                : phase === 'complete'
                  ? 'COMPLETE'
                  : phase === 'cancelled'
                    ? 'CANCELLED'
                    : 'ERROR';

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg
        viewBox="0 0 320 270"
        className="w-full max-w-[340px] select-none overflow-visible"
        role="img"
        aria-label={`Speedometer readout ${formatSpeedValue(currentSpeedMbps, unit)} ${unit}, phase ${phaseLabel}`}
      >
        <defs>
          <linearGradient id="speedlyCyanViolet" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#06B6D4" />
            <stop offset="65%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
          <linearGradient id="speedlyUploadGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="100%" stopColor="#C084FC" />
          </linearGradient>
          <filter id="speedlyGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Outer progress track */}
        <path
          d={outerArcPath}
          fill="none"
          stroke="currentColor"
          className="text-slate-800/70 [.light_&]:text-slate-300"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {clampedProgress > 0 && (
          <path
            d={outerArcPath}
            fill="none"
            stroke={accentColor}
            strokeOpacity="0.7"
            strokeWidth="3"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={100 - clampedProgress}
            style={{ transition: 'stroke-dashoffset 200ms ease-out' }}
          />
        )}

        {/* Main gauge track */}
        <path
          d={mainArcPath}
          fill="none"
          stroke="currentColor"
          className="text-slate-800 [.light_&]:text-slate-200"
          strokeWidth="14"
          strokeLinecap="round"
        />

        {/* Active speed arc */}
        {activePct > 0.3 && (
          <path
            d={mainArcPath}
            fill="none"
            stroke={isUpload ? 'url(#speedlyUploadGrad)' : 'url(#speedlyCyanViolet)'}
            strokeWidth="14"
            strokeLinecap="round"
            filter="url(#speedlyGlow)"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={100 - activePct}
            style={{ transition: 'stroke-dashoffset 180ms ease-out' }}
          />
        )}

        {/* Scale ticks */}
        {SCALE_TICKS.map((tick) => {
          const tickRatio = mbpsToRatio(tick);
          const angle = startAngle + tickRatio * sweep;
          const outer = polarToCartesian(160, 160, 102, angle);
          const inner = polarToCartesian(160, 160, 94, angle);
          const labelPos = polarToCartesian(160, 160, 79, angle);
          return (
            <g key={tick}>
              <line
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke="currentColor"
                className="text-slate-500"
                strokeWidth="1.5"
              />
              <text
                x={labelPos.x}
                y={labelPos.y + 3}
                textAnchor="middle"
                className="fill-[var(--text-secondary)] font-mono text-[9px]"
              >
                {tick === 1000 ? '1G' : tick}
              </text>
            </g>
          );
        })}

        {/* Telemetry needle */}
        <line
          x1="160"
          y1="160"
          x2={needleTip.x}
          y2={needleTip.y}
          stroke={accentColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ transition: 'all 180ms ease-out' }}
        />
        <circle cx="160" cy="160" r="7" fill="var(--bg-surface)" stroke={accentColor} strokeWidth="2.5" />

        {/* Phase badge inside gauge */}
        <text
          x="160"
          y="122"
          textAnchor="middle"
          className="fill-[var(--text-secondary)] font-mono text-[10px] font-semibold tracking-[0.2em]"
        >
          {phaseLabel}
        </text>

        {/* Primary tabular numeric readout */}
        <text
          x="160"
          y="214"
          textAnchor="middle"
          className="fill-[var(--text-primary)] font-mono text-[38px] font-bold tabular-nums"
        >
          {currentSpeedMbps > 0 ? formatSpeedValue(currentSpeedMbps, unit) : '0.00'}
        </text>
        <text
          x="160"
          y="236"
          textAnchor="middle"
          className="fill-[var(--text-secondary)] font-mono text-xs font-medium"
        >
          {unit}
        </text>
      </svg>

      <p className="mt-1 text-center text-xs font-medium text-[var(--text-secondary)]">{statusMessage}</p>
    </div>
  );
};
