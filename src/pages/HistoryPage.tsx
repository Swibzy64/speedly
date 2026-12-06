import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileJson,
  FileSpreadsheet,
  GitCompare,
  History,
  Share2,
  Trash2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../components/common/Card';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';
import { ShareCardModal } from '../components/speedtest/ShareCardModal';
import { useHistory } from '../hooks/useHistory';
import { useSettings } from '../hooks/useSettings';
import type { SpeedTestResult } from '../types/speedtest';
import {
  convertSpeed,
  formatDateTime,
  formatMs,
  formatShortDate,
  formatSpeedWithUnit,
  resultsToCsv,
} from '../utils/format';
import { maxVal, mean, minVal } from '../utils/statistics';

type RangeFilter = 'all' | '7d' | '30d' | 'last10';

export const HistoryPage: React.FC = () => {
  const { results, loading, deleteResult, clearHistory } = useHistory();
  const { settings } = useSettings();
  const [range, setRange] = useState<RangeFilter>('all');
  const [shareTarget, setShareTarget] = useState<SpeedTestResult | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    const now = Date.now();
    if (range === 'last10') return results.slice(0, 10);
    if (range === '7d') return results.filter((r) => now - new Date(r.timestamp).getTime() <= 7 * 86400_000);
    if (range === '30d') return results.filter((r) => now - new Date(r.timestamp).getTime() <= 30 * 86400_000);
    return results;
  }, [results, range]);

  const chronological = useMemo(() => [...filtered].reverse(), [filtered]);

  const chartData = useMemo(
    () =>
      chronological.map((r) => ({
        date: formatShortDate(r.timestamp),
        download: Number(convertSpeed(r.download.finalMbps, settings.speedUnit).toFixed(2)),
        upload: Number(convertSpeed(r.upload.finalMbps, settings.speedUnit).toFixed(2)),
        pingIdle: r.latency.idleMs,
        pingLoadedDl: r.latency.downloadLoadedMs ?? r.latency.idleMs,
        pingLoadedUl: r.latency.uploadLoadedMs ?? r.latency.idleMs,
        jitter: r.latency.jitterAvgMs,
        stability: r.stability.score,
      })),
    [chronological, settings.speedUnit],
  );

  const stats = useMemo(() => {
    if (filtered.length === 0) return null;
    const dls = filtered.map((r) => r.download.finalMbps);
    const uls = filtered.map((r) => r.upload.finalMbps);
    const pings = filtered.map((r) => r.latency.idleMs);
    const scores = filtered.map((r) => r.score?.overall).filter((s): s is number => typeof s === 'number');
    return {
      dlAvg: mean(dls),
      dlMax: maxVal(dls),
      dlMin: minVal(dls),
      ulAvg: mean(uls),
      ulMax: maxVal(uls),
      ulMin: minVal(uls),
      pingAvg: mean(pings),
      pingMin: minVal(pings),
      pingMax: maxVal(pings),
      scoreAvg: scores.length ? Math.round(mean(scores)) : null,
    };
  }, [filtered]);

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Analytics &amp; Test History
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Local-first performance trends, loaded latency tracking, CSV/JSON exports, and historical comparisons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {results.length > 0 && (
            <>
              <button
                type="button"
                onClick={() =>
                  downloadFile(resultsToCsv(filtered), `speedly-history-${Date.now()}.csv`, 'text/csv;charset=utf-8')
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-cyan-400/50"
              >
                <FileSpreadsheet className="h-4 w-4 text-cyan-400" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadFile(JSON.stringify(filtered, null, 2), `speedly-history-${Date.now()}.json`, 'application/json')
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-violet-400/50"
              >
                <FileJson className="h-4 w-4 text-violet-400" />
                Export JSON
              </button>
              {results.length >= 2 && (
                <Link
                  to="/compare"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400/15 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-400/25"
                >
                  <GitCompare className="h-4 w-4" />
                  Compare Tests
                </Link>
              )}
            </>
          )}
        </div>
      </div>

      {loading ? (
        <Card className="py-12 text-center text-sm text-[var(--text-secondary)]">Loading local test history...</Card>
      ) : results.length === 0 ? (
        <EmptyState
          icon={History}
          title="No Saved Tests Yet"
          description="Speedly stores your speed test results locally in IndexedDB with zero account required. Run your first test to unlock historical analytics and comparisons."
          action={
            <Link to="/test" className="rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950">
              Run Speed Test
            </Link>
          }
        />
      ) : (
        <>
          {/* Time Range & Aggregate Stats */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
              {(
                [
                  { id: 'all', label: 'All Time' },
                  { id: 'last10', label: 'Last 10' },
                  { id: '7d', label: '7 Days' },
                  { id: '30d', label: '30 Days' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    range === opt.id
                      ? 'bg-cyan-400 text-slate-950'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/30 px-3 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All History
              </button>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-rose-300">Delete all {results.length} saved runs?</span>
                <button
                  type="button"
                  onClick={() => {
                    void clearHistory();
                    setConfirmClear(false);
                  }}
                  className="rounded-lg bg-rose-500 px-3 py-1 font-semibold text-white"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-lg border border-[var(--border-subtle)] px-3 py-1 text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {stats && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <div className="text-xs text-[var(--text-secondary)]">Download Avg (Min / Max)</div>
                <div className="mt-1 font-mono text-xl font-bold text-cyan-400">
                  {formatSpeedWithUnit(stats.dlAvg, settings.speedUnit)}
                </div>
                <div className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
                  {formatSpeedWithUnit(stats.dlMin, settings.speedUnit)} /{' '}
                  {formatSpeedWithUnit(stats.dlMax, settings.speedUnit)}
                </div>
              </Card>
              <Card>
                <div className="text-xs text-[var(--text-secondary)]">Upload Avg (Min / Max)</div>
                <div className="mt-1 font-mono text-xl font-bold text-violet-400">
                  {formatSpeedWithUnit(stats.ulAvg, settings.speedUnit)}
                </div>
                <div className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
                  {formatSpeedWithUnit(stats.ulMin, settings.speedUnit)} /{' '}
                  {formatSpeedWithUnit(stats.ulMax, settings.speedUnit)}
                </div>
              </Card>
              <Card>
                <div className="text-xs text-[var(--text-secondary)]">Idle Ping Avg (Min / Max)</div>
                <div className="mt-1 font-mono text-xl font-bold text-sky-400">{formatMs(stats.pingAvg)}</div>
                <div className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
                  {formatMs(stats.pingMin)} / {formatMs(stats.pingMax)}
                </div>
              </Card>
              <Card>
                <div className="text-xs text-[var(--text-secondary)]">Mean Speedly Score</div>
                <div className="mt-1 font-mono text-xl font-bold text-emerald-400">
                  {stats.scoreAvg !== null ? `${stats.scoreAvg}/100` : '—'}
                </div>
                <div className="mt-1 text-xs text-[var(--text-secondary)]">{filtered.length} recorded tests</div>
              </Card>
            </div>
          )}

          {/* Interactive Analytics Charts */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Download &amp; Upload Over Time ({settings.speedUnit})
              </h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 6, right: 8, left: -14, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94A3B8' }} />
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
                      dataKey="download"
                      name={`Download (${settings.speedUnit})`}
                      stroke="#22D3EE"
                      fill="#22D3EE"
                      fillOpacity={0.18}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="upload"
                      name={`Upload (${settings.speedUnit})`}
                      stroke="#A855F7"
                      fill="#A855F7"
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Idle vs Loaded Latency (ms)
              </h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 6, right: 8, left: -14, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94A3B8' }} />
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
                    <Line type="monotone" dataKey="pingIdle" name="Idle Ping" stroke="#38BDF8" strokeWidth={2} />
                    <Line
                      type="monotone"
                      dataKey="pingLoadedDl"
                      name="DL Loaded Ping"
                      stroke="#22D3EE"
                      strokeDasharray="4 4"
                      strokeWidth={1.8}
                    />
                    <Line
                      type="monotone"
                      dataKey="pingLoadedUl"
                      name="UL Loaded Ping"
                      stroke="#A855F7"
                      strokeDasharray="4 4"
                      strokeWidth={1.8}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="lg:col-span-2">
              <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Jitter (ms) &amp; Connection Stability Score
              </h2>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 6, right: 8, left: -14, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 10, fill: '#94A3B8' }} unit="ms" />
                    <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A1022',
                        borderColor: 'rgba(16,185,129,0.35)',
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: '#F1F5F9',
                      }}
                    />
                    <Line yAxisId="left" type="monotone" dataKey="jitter" name="Jitter (ms)" stroke="#F59E0B" strokeWidth={2} />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="stability"
                      name="Stability (/100)"
                      stroke="#10B981"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* History Table */}
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Recorded Tests</h2>
              <span className="text-xs text-[var(--text-secondary)]">{filtered.length} entries</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    <th className="py-2.5 pr-3 font-semibold">Date</th>
                    <th className="py-2.5 pr-3 font-semibold">Download</th>
                    <th className="py-2.5 pr-3 font-semibold">Upload</th>
                    <th className="py-2.5 pr-3 font-semibold">Ping</th>
                    <th className="py-2.5 pr-3 font-semibold">Jitter</th>
                    <th className="py-2.5 pr-3 font-semibold">Probe Loss</th>
                    <th className="py-2.5 pr-3 font-semibold">Server</th>
                    <th className="py-2.5 pr-3 font-semibold">Score</th>
                    <th className="py-2.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-500/5">
                      <td className="py-2.5 pr-3 font-mono text-[var(--text-primary)]">
                        {formatDateTime(item.timestamp)}
                      </td>
                      <td className="py-2.5 pr-3 font-mono font-semibold text-cyan-400">
                        {formatSpeedWithUnit(item.download.finalMbps, settings.speedUnit)}
                      </td>
                      <td className="py-2.5 pr-3 font-mono font-semibold text-violet-400">
                        {formatSpeedWithUnit(item.upload.finalMbps, settings.speedUnit)}
                      </td>
                      <td className="py-2.5 pr-3 font-mono">{formatMs(item.latency.idleMs)}</td>
                      <td className="py-2.5 pr-3 font-mono">{formatMs(item.latency.jitterAvgMs)}</td>
                      <td className="py-2.5 pr-3 font-mono">
                        {item.packetProbe.lossPct !== null ? `${item.packetProbe.lossPct}%` : '—'}
                      </td>
                      <td className="py-2.5 pr-3 text-[var(--text-secondary)]">
                        {item.server.name}
                        {item.isp ? ` • ${item.isp}` : ''}
                      </td>
                      <td className="py-2.5 pr-3">
                        {item.score ? (
                          <StatusBadge tone={item.score.overall >= 75 ? 'emerald' : 'cyan'}>
                            {item.score.overall}
                          </StatusBadge>
                        ) : (
                          'N/A'
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setShareTarget(item)}
                            title="Share or download result card"
                            aria-label="Share result"
                            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-cyan-400/15 hover:text-cyan-400"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteResult(item.id)}
                            title="Delete result"
                            aria-label="Delete result"
                            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-rose-500/15 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {shareTarget && (
        <ShareCardModal result={shareTarget} unit={settings.speedUnit} onClose={() => setShareTarget(null)} />
      )}
    </div>
  );
};
