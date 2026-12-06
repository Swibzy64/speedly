import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompare } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';
import { useHistory } from '../hooks/useHistory';
import { useSettings } from '../hooks/useSettings';
import { convertSpeed, formatDateTime, formatMs, formatSpeedWithUnit } from '../utils/format';

function pctDiff(baseline: number, current: number): string {
  if (!Number.isFinite(baseline) || baseline === 0) return '—';
  const delta = ((current - baseline) / baseline) * 100;
  const sign = delta > 0 ? '+' : '';
  return `${sign}${delta.toFixed(1)}%`;
}

export const ComparePage: React.FC = () => {
  const { results } = useHistory();
  const { settings } = useSettings();

  const [idA, setIdA] = useState<string>(() => results[1]?.id || results[0]?.id || '');
  const [idB, setIdB] = useState<string>(() => results[0]?.id || '');

  const testA = useMemo(() => results.find((r) => r.id === idA) || results[1] || results[0] || null, [results, idA]);
  const testB = useMemo(() => results.find((r) => r.id === idB) || results[0] || null, [results, idB]);

  if (results.length < 2 || !testA || !testB) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Connection Comparison</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Side-by-side delta analysis across saved speed tests.
          </p>
        </div>
        <EmptyState
          icon={GitCompare}
          title="At Least Two Tests Required"
          description="Run at least two speed tests so Speedly can compare download, upload, ping, jitter, stability, and Speedly Score side by side."
          action={
            <Link to="/test" className="rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950">
              Run Speed Test
            </Link>
          }
        />
      </div>
    );
  }

  const rows = [
    {
      metric: 'Download',
      a: formatSpeedWithUnit(testA.download.finalMbps, settings.speedUnit),
      b: formatSpeedWithUnit(testB.download.finalMbps, settings.speedUnit),
      delta: pctDiff(testA.download.finalMbps, testB.download.finalMbps),
      improved: testB.download.finalMbps >= testA.download.finalMbps,
    },
    {
      metric: 'Upload',
      a: formatSpeedWithUnit(testA.upload.finalMbps, settings.speedUnit),
      b: formatSpeedWithUnit(testB.upload.finalMbps, settings.speedUnit),
      delta: pctDiff(testA.upload.finalMbps, testB.upload.finalMbps),
      improved: testB.upload.finalMbps >= testA.upload.finalMbps,
    },
    {
      metric: 'Idle Ping',
      a: formatMs(testA.latency.idleMs),
      b: formatMs(testB.latency.idleMs),
      delta: pctDiff(testA.latency.idleMs, testB.latency.idleMs),
      improved: testB.latency.idleMs <= testA.latency.idleMs,
    },
    {
      metric: 'Jitter',
      a: formatMs(testA.latency.jitterAvgMs),
      b: formatMs(testB.latency.jitterAvgMs),
      delta: pctDiff(testA.latency.jitterAvgMs, testB.latency.jitterAvgMs),
      improved: testB.latency.jitterAvgMs <= testA.latency.jitterAvgMs,
    },
    {
      metric: 'Stability',
      a: `${testA.stability.score}/100`,
      b: `${testB.stability.score}/100`,
      delta: pctDiff(testA.stability.score, testB.stability.score),
      improved: testB.stability.score >= testA.stability.score,
    },
    {
      metric: 'Speedly Score',
      a: testA.score ? `${testA.score.overall}/100` : 'N/A',
      b: testB.score ? `${testB.score.overall}/100` : 'N/A',
      delta: testA.score && testB.score ? pctDiff(testA.score.overall, testB.score.overall) : '—',
      improved: (testB.score?.overall ?? 0) >= (testA.score?.overall ?? 0),
    },
  ];

  const chartData = [
    {
      metric: `Download (${settings.speedUnit})`,
      Baseline: Number(convertSpeed(testA.download.finalMbps, settings.speedUnit).toFixed(2)),
      Comparison: Number(convertSpeed(testB.download.finalMbps, settings.speedUnit).toFixed(2)),
    },
    {
      metric: `Upload (${settings.speedUnit})`,
      Baseline: Number(convertSpeed(testA.upload.finalMbps, settings.speedUnit).toFixed(2)),
      Comparison: Number(convertSpeed(testB.upload.finalMbps, settings.speedUnit).toFixed(2)),
    },
    {
      metric: 'Ping (ms)',
      Baseline: testA.latency.idleMs,
      Comparison: testB.latency.idleMs,
    },
    {
      metric: 'Stability (/100)',
      Baseline: testA.stability.score,
      Comparison: testB.stability.score,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Connection Comparison</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Select any two saved measurements to inspect percentage changes and performance shifts.
        </p>
      </div>

      {/* Selectors */}
      <Card className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-cyan-400">
            Baseline Run (A)
          </label>
          <select
            value={testA.id}
            onChange={(e) => setIdA(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
          >
            {results.map((r) => (
              <option key={r.id} value={r.id}>
                {formatDateTime(r.timestamp)} — {formatSpeedWithUnit(r.download.finalMbps, settings.speedUnit)} ↓ /{' '}
                {r.server.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-violet-400">
            Comparison Run (B)
          </label>
          <select
            value={testB.id}
            onChange={(e) => setIdB(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm text-[var(--text-primary)]"
          >
            {results.map((r) => (
              <option key={r.id} value={r.id}>
                {formatDateTime(r.timestamp)} — {formatSpeedWithUnit(r.download.finalMbps, settings.speedUnit)} ↓ /{' '}
                {r.server.name}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Side-by-side table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                <th className="py-2.5 pr-4">Metric</th>
                <th className="py-2.5 pr-4 text-cyan-400">Baseline (A)</th>
                <th className="py-2.5 pr-4 text-violet-400">Comparison (B)</th>
                <th className="py-2.5">Delta (B vs A)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rows.map((row) => (
                <tr key={row.metric}>
                  <td className="py-3 pr-4 font-semibold text-[var(--text-primary)]">{row.metric}</td>
                  <td className="py-3 pr-4 font-mono">{row.a}</td>
                  <td className="py-3 pr-4 font-mono">{row.b}</td>
                  <td className="py-3">
                    <StatusBadge tone={row.improved ? 'emerald' : 'amber'}>{row.delta}</StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Chart */}
      <Card>
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Visual Side-by-Side Comparison
        </h2>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#94A3B8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0A1022',
                  borderColor: 'rgba(34,211,238,0.35)',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#F1F5F9',
                }}
              />
              <Legend />
              <Bar dataKey="Baseline" name="Baseline (A)" fill="#22D3EE" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Comparison" name="Comparison (B)" fill="#A855F7" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};
