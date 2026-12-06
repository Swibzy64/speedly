import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Line,
  ComposedChart,
} from 'recharts';
import type { SpeedUnit } from '../../types/settings';
import type { LatencySample, ThroughputSample } from '../../types/speedtest';
import { convertSpeed } from '../../utils/format';

interface LiveThroughputChartProps {
  downloadSamples: ThroughputSample[];
  uploadSamples: ThroughputSample[];
  latencySamples: LatencySample[];
  unit: SpeedUnit;
}

export const LiveThroughputChart: React.FC<LiveThroughputChartProps> = ({
  downloadSamples,
  uploadSamples,
  latencySamples,
  unit,
}) => {
  const dlData = useMemo(
    () =>
      downloadSamples.map((s) => ({
        sec: Number((s.elapsedMs / 1000).toFixed(1)),
        speed: Number(convertSpeed(s.mbps, unit).toFixed(2)),
        loadedPing: s.loadedPingMs,
      })),
    [downloadSamples, unit],
  );

  const ulData = useMemo(
    () =>
      uploadSamples.map((s) => ({
        sec: Number((s.elapsedMs / 1000).toFixed(1)),
        speed: Number(convertSpeed(s.mbps, unit).toFixed(2)),
        loadedPing: s.loadedPingMs,
      })),
    [uploadSamples, unit],
  );

  const rttData = useMemo(
    () =>
      latencySamples.map((s) => ({
        seq: `#${s.seq}`,
        rtt: s.rttMs,
        phase: s.phase,
      })),
    [latencySamples],
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Download Live Graph */}
      <div className="surface-card rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Live Download ({unit})
          </h3>
          <span className="font-mono text-xs text-cyan-400">{dlData.length} samples</span>
        </div>
        <div className="h-44 w-full">
          {dlData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dlData} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="dlAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="sec" tick={{ fontSize: 10, fill: '#94A3B8' }} unit="s" />
                <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1022',
                    borderColor: 'rgba(34,211,238,0.35)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="speed"
                  name={`Download (${unit})`}
                  stroke="#22D3EE"
                  strokeWidth={2}
                  fill="url(#dlAreaGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[var(--text-secondary)]">
              Waiting for download samples...
            </div>
          )}
        </div>
      </div>

      {/* Upload Live Graph */}
      <div className="surface-card rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Live Upload ({unit})
          </h3>
          <span className="font-mono text-xs text-violet-400">{ulData.length} samples</span>
        </div>
        <div className="h-44 w-full">
          {ulData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ulData} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="ulAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#A855F7" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#A855F7" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="sec" tick={{ fontSize: 10, fill: '#94A3B8' }} unit="s" />
                <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1022',
                    borderColor: 'rgba(168,85,247,0.35)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="speed"
                  name={`Upload (${unit})`}
                  stroke="#A855F7"
                  strokeWidth={2}
                  fill="url(#ulAreaGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[var(--text-secondary)]">
              Waiting for upload samples...
            </div>
          )}
        </div>
      </div>

      {/* Latency Variation Graph */}
      <div className="surface-card rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Latency Variation (ms)
          </h3>
          <span className="font-mono text-xs text-sky-400">{rttData.length} probes</span>
        </div>
        <div className="h-44 w-full">
          {rttData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={rttData} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="seq" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} unit="ms" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1022',
                    borderColor: 'rgba(56,189,248,0.35)',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="rtt"
                  name="RTT (ms)"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#38BDF8' }}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[var(--text-secondary)]">
              Waiting for latency probes...
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
