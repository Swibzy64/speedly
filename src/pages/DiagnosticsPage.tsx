import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  Gauge,
  Globe,
  Info,
  Play,
  RefreshCw,
  Shield,
  Waves,
  XCircle,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../components/common/Card';
import { StatusBadge } from '../components/common/StatusBadge';
import { useHistory } from '../hooks/useHistory';
import { useServers } from '../hooks/useServers';
import { useSpeedTest } from '../hooks/useSpeedTest';
import { checkNetworkCapabilities } from '../services/capabilityService';
import { runDnsDiagnostics } from '../services/dnsService';
import { fetchIpInformation } from '../services/ipService';
import type { DnsDiagnosticsReport, IpInfo, NetworkCapabilityReport } from '../types/diagnostics';
import { formatMs } from '../utils/format';
import { computeJitter, maxVal, mean, minVal, stdDev } from '../utils/statistics';

interface ProbeSample {
  seq: number;
  rttMs: number;
}

export const DiagnosticsPage: React.FC = () => {
  const { selectedServer } = useServers();
  const { state } = useSpeedTest();
  const { results } = useHistory();
  const latestResult = state.result || results[0] || null;

  const [ipInfo, setIpInfo] = useState<IpInfo | null>(null);
  const [ipLoading, setIpLoading] = useState(false);

  const [dnsReport, setDnsReport] = useState<DnsDiagnosticsReport | null>(null);
  const [dnsLoading, setDnsLoading] = useState(false);
  const [customDnsHost, setCustomDnsHost] = useState('');

  const [capReport, setCapReport] = useState<NetworkCapabilityReport | null>(null);
  const [capLoading, setCapLoading] = useState(false);

  const [latencyProbes, setLatencyProbes] = useState<ProbeSample[]>([]);
  const [latencyProbing, setLatencyProbing] = useState(false);
  const [latencyTargetLabel, setLatencyTargetLabel] = useState<string>('');

  const loadIp = useCallback(async () => {
    setIpLoading(true);
    try {
      const data = await fetchIpInformation();
      setIpInfo(data);
    } finally {
      setIpLoading(false);
    }
  }, []);

  const loadDns = useCallback(async (host?: string) => {
    setDnsLoading(true);
    try {
      const report = await runDnsDiagnostics(host);
      setDnsReport(report);
    } finally {
      setDnsLoading(false);
    }
  }, []);

  const loadCapabilities = useCallback(async () => {
    setCapLoading(true);
    try {
      const report = await checkNetworkCapabilities();
      setCapReport(report);
    } finally {
      setCapLoading(false);
    }
  }, []);

  const runStandaloneLatency = useCallback(async () => {
    setLatencyProbing(true);
    const samples: ProbeSample[] = [];
    // Probe selected test node if reachable, otherwise Cloudflare DoH HTTPS endpoint
    let targetUrl = 'https://cloudflare-dns.com/dns-query?name=speedly.dev&type=A';
    let label = 'Cloudflare DoH Edge (1.1.1.1)';

    if (selectedServer) {
      try {
        const probeRes = await fetch(`${selectedServer.baseUrl}${selectedServer.pingPath}?r=${Date.now()}`, {
          cache: 'no-store',
        });
        if (probeRes.ok) {
          targetUrl = `${selectedServer.baseUrl}${selectedServer.pingPath}`;
          label = `${selectedServer.name} (${selectedServer.city})`;
        }
      } catch {
        // Fallback cleanly to DoH edge probe
      }
    }

    setLatencyTargetLabel(label);

    try {
      for (let i = 1; i <= 15; i += 1) {
        const sep = targetUrl.includes('?') ? '&' : '?';
        const start = performance.now();
        try {
          await fetch(`${targetUrl}${sep}_=${Date.now()}_${i}`, {
            cache: 'no-store',
            headers: targetUrl.includes('cloudflare-dns') ? { Accept: 'application/dns-json' } : undefined,
          });
          samples.push({ seq: i, rttMs: Number((performance.now() - start).toFixed(2)) });
          setLatencyProbes([...samples]);
        } catch {
          // Skip failed probe
        }
      }
    } finally {
      setLatencyProbing(false);
    }
  }, [selectedServer]);

  const runAllDiagnostics = useCallback(() => {
    void loadIp();
    void loadDns(customDnsHost);
    void loadCapabilities();
    void runStandaloneLatency();
  }, [loadIp, loadDns, loadCapabilities, runStandaloneLatency, customDnsHost]);

  useEffect(() => {
    runAllDiagnostics();
    // Initial diagnostic run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rttValues = latencyProbes.map((p) => p.rttMs);
  const probeJitter = computeJitter(rttValues);
  const probeStdDev = stdDev(rttValues);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Network Diagnostics</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Deep inspection across IP intelligence, DNS-over-HTTPS resolution, latency jitter, bufferbloat, and browser
            network capabilities.
          </p>
        </div>

        <button
          type="button"
          onClick={runAllDiagnostics}
          className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300"
        >
          <RefreshCw className="h-4 w-4" />
          Run Full Diagnostics
        </button>
      </div>

      {/* Module A: IP Information */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Globe className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">A. IP Information</h2>
          </div>
          <div className="flex items-center gap-2">
            {ipInfo && <StatusBadge tone="cyan">Provider: {ipInfo.provider}</StatusBadge>}
            <button
              type="button"
              onClick={() => void loadIp()}
              disabled={ipLoading}
              className="rounded-lg border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {ipLoading ? 'Checking...' : 'Refresh'}
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Public IPv4', value: ipInfo?.ipv4 || 'Not detected' },
            { label: 'Public IPv6', value: ipInfo?.ipv6 || 'Not detected' },
            { label: 'ISP / Carrier', value: ipInfo?.isp || 'Unavailable' },
            { label: 'ASN', value: ipInfo?.asn || 'Unavailable' },
            {
              label: 'Approximate Location',
              value: ipInfo?.city || ipInfo?.country ? `${ipInfo.city || 'Unknown'}, ${ipInfo.country || ''}` : 'Unavailable',
            },
            { label: 'Country', value: ipInfo?.country ? `${ipInfo.country} (${ipInfo.countryCode || ''})` : 'Unavailable' },
            { label: 'Reverse DNS (PTR)', value: ipInfo?.reverseDns || 'No PTR record' },
            {
              label: 'IP Stack Support',
              value:
                ipInfo?.ipv4 && ipInfo?.ipv6
                  ? 'Dual-Stack (IPv4 + IPv6)'
                  : ipInfo?.ipv4
                    ? 'IPv4 Only'
                    : ipInfo?.ipv6
                      ? 'IPv6 Only'
                      : 'Undetermined',
            },
          ].map((item) => (
            <div key={item.label} className="surface-elevated rounded-xl p-3.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {item.label}
              </div>
              <div className="mt-1 break-all font-mono text-sm font-semibold text-[var(--text-primary)]">
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Module B: DNS Diagnostics */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-violet-400" />
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">B. DNS Diagnostics</h2>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void loadDns(customDnsHost);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={customDnsHost}
              onChange={(e) => setCustomDnsHost(e.target.value)}
              placeholder="Test custom hostname (e.g. openai.com)"
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={dnsLoading}
              className="rounded-lg bg-violet-500/20 px-3 py-1.5 text-xs font-semibold text-violet-300 hover:bg-violet-500/30"
            >
              {dnsLoading ? 'Testing...' : 'Run DNS Checks'}
            </button>
          </form>
        </div>

        {dnsReport && (
          <>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="surface-elevated rounded-xl p-3.5">
                <div className="text-xs text-[var(--text-secondary)]">Average DoH Lookup Time</div>
                <div className="mt-1 font-mono text-xl font-bold text-cyan-400">
                  {formatMs(dnsReport.averageRttMs)}
                </div>
              </div>
              <div className="surface-elevated rounded-xl p-3.5">
                <div className="text-xs text-[var(--text-secondary)]">Cross-Resolver Consistency</div>
                <div className="mt-1 font-mono text-xl font-bold text-emerald-400">
                  {dnsReport.consistencyPct !== null ? `${dnsReport.consistencyPct}%` : '—'}
                </div>
              </div>
              <div className="surface-elevated rounded-xl p-3.5">
                <div className="text-xs text-[var(--text-secondary)]">Resolvers Queried</div>
                <div className="mt-1 text-xs font-semibold text-[var(--text-primary)]">
                  {dnsReport.primaryResolver} &amp; {dnsReport.secondaryResolver}
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    <th className="py-2 pr-3 font-semibold">Hostname</th>
                    <th className="py-2 pr-3 font-semibold">Resolver</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 pr-3 font-semibold">RTT</th>
                    <th className="py-2 pr-3 font-semibold">Answers</th>
                    <th className="py-2 font-semibold">Consistency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {dnsReport.checks.map((chk, idx) => (
                    <tr key={`${chk.hostname}-${chk.resolver}-${idx}`}>
                      <td className="py-2 pr-3 font-mono text-[var(--text-primary)]">{chk.hostname}</td>
                      <td className="py-2 pr-3 text-[var(--text-secondary)]">{chk.resolver}</td>
                      <td className="py-2 pr-3">
                        <StatusBadge
                          tone={
                            chk.status === 'resolved'
                              ? 'emerald'
                              : chk.status === 'nxdomain'
                                ? 'amber'
                                : 'rose'
                          }
                        >
                          {chk.status.toUpperCase()}
                        </StatusBadge>
                      </td>
                      <td className="py-2 pr-3 font-mono tabular-nums">{formatMs(chk.rttMs)}</td>
                      <td className="py-2 pr-3 font-mono text-[11px] text-[var(--text-secondary)]">
                        {chk.error || (chk.answers.length > 0 ? chk.answers.slice(0, 2).join(', ') : '—')}
                      </td>
                      <td className="py-2">
                        {chk.consistentAcrossResolvers === null
                          ? '—'
                          : chk.consistentAcrossResolvers
                            ? 'Consistent'
                            : 'Divergent'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-3 flex items-start gap-1.5 text-xs text-[var(--text-secondary)]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
              {dnsReport.resolverNote}
            </p>
          </>
        )}
      </Card>

      {/* Module C & D: Latency Diagnostics & Connection Stability */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Activity className="h-5 w-5 text-sky-400" />
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">C. Latency Diagnostics</h2>
            </div>
            <button
              type="button"
              onClick={() => void runStandaloneLatency()}
              disabled={latencyProbing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <Play className="h-3 w-3" />
              {latencyProbing ? 'Probing...' : 'Re-probe (15x)'}
            </button>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">Target: {latencyTargetLabel || 'Initializing...'}</p>

          <div className="mt-4 grid grid-cols-4 gap-2 text-xs">
            <div className="surface-elevated rounded-xl p-3">
              <div className="text-[var(--text-secondary)]">Min</div>
              <div className="mt-1 font-mono font-bold">{rttValues.length ? formatMs(minVal(rttValues)) : '—'}</div>
            </div>
            <div className="surface-elevated rounded-xl p-3">
              <div className="text-[var(--text-secondary)]">Average</div>
              <div className="mt-1 font-mono font-bold">{rttValues.length ? formatMs(mean(rttValues)) : '—'}</div>
            </div>
            <div className="surface-elevated rounded-xl p-3">
              <div className="text-[var(--text-secondary)]">Max</div>
              <div className="mt-1 font-mono font-bold">{rttValues.length ? formatMs(maxVal(rttValues)) : '—'}</div>
            </div>
            <div className="surface-elevated rounded-xl p-3">
              <div className="text-[var(--text-secondary)]">Jitter</div>
              <div className="mt-1 font-mono font-bold">{rttValues.length >= 2 ? formatMs(probeJitter.avgMs) : '—'}</div>
            </div>
          </div>

          <div className="mt-4 h-44 w-full">
            {latencyProbes.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={latencyProbes} margin={{ top: 5, right: 8, left: -16, bottom: 0 }}>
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
                  <Line type="monotone" dataKey="rttMs" name="RTT (ms)" stroke="#38BDF8" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[var(--text-secondary)]">
                Running latency probes...
              </div>
            )}
          </div>
        </Card>

        {/* Module D: Connection Stability */}
        <Card>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Waves className="h-5 w-5 text-emerald-400" />
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">D. Connection Stability</h2>
            </div>
            {latestResult && (
              <StatusBadge tone={latestResult.stability.score >= 75 ? 'emerald' : 'amber'}>
                Stability {latestResult.stability.score}/100
              </StatusBadge>
            )}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div className="surface-elevated rounded-xl p-3.5">
              <div className="text-[var(--text-secondary)]">Probe RTT Std Dev</div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                {rttValues.length >= 2 ? formatMs(probeStdDev) : '—'}
              </div>
            </div>
            <div className="surface-elevated rounded-xl p-3.5">
              <div className="text-[var(--text-secondary)]">Throughput Consistency (COV)</div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                {latestResult?.stability.throughputCovPct !== null && latestResult?.stability.throughputCovPct !== undefined
                  ? `${latestResult.stability.throughputCovPct.toFixed(1)}%`
                  : 'Run speed test'}
              </div>
            </div>
            <div className="surface-elevated rounded-xl p-3.5">
              <div className="text-[var(--text-secondary)]">Probe Interruptions</div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                {latestResult ? latestResult.stability.interruptionCount : 15 - latencyProbes.length}
              </div>
            </div>
            <div className="surface-elevated rounded-xl p-3.5">
              <div className="text-[var(--text-secondary)]">Max Latency Fluctuation</div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">
                {rttValues.length >= 2 ? formatMs(probeJitter.maxMs) : '—'}
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-[var(--text-secondary)]">
            Stability evaluates how evenly your link sustains bandwidth and round-trip latency over time. Lower throughput
            coefficient of variation (COV%) and tighter RTT standard deviation indicate fewer congestion spikes or Wi-Fi
            retransmissions.
          </p>
        </Card>
      </div>

      {/* Module E: Bufferbloat */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Gauge className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              E. Bufferbloat (Loaded Latency Analysis)
            </h2>
          </div>
          <StatusBadge
            tone={
              latestResult?.bufferbloat.grade === 'A+' || latestResult?.bufferbloat.grade === 'A'
                ? 'emerald'
                : 'amber'
            }
          >
            {latestResult ? `Grade: ${latestResult.bufferbloat.grade}` : 'Requires Speed Test'}
          </StatusBadge>
        </div>

        {latestResult ? (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="surface-elevated rounded-xl p-4">
                <div className="text-xs text-[var(--text-secondary)]">Idle Latency</div>
                <div className="mt-1 font-mono text-2xl font-bold text-[var(--text-primary)]">
                  {formatMs(latestResult.latency.idleMs)}
                </div>
              </div>
              <div className="surface-elevated rounded-xl p-4">
                <div className="text-xs text-[var(--text-secondary)]">Download-Loaded Latency</div>
                <div className="mt-1 font-mono text-2xl font-bold text-cyan-400">
                  {formatMs(latestResult.latency.downloadLoadedMs)}
                </div>
              </div>
              <div className="surface-elevated rounded-xl p-4">
                <div className="text-xs text-[var(--text-secondary)]">Upload-Loaded Latency</div>
                <div className="mt-1 font-mono text-2xl font-bold text-violet-400">
                  {formatMs(latestResult.latency.uploadLoadedMs)}
                </div>
              </div>
            </div>
            <p className="text-sm text-[var(--text-secondary)]">{latestResult.bufferbloat.explanation}</p>
          </div>
        ) : (
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            Run a full speed test to compare idle latency against download-loaded and upload-loaded RTT. Browser tests
            measure end-to-end HTTP latency inflation and do not inspect router hardware queues directly.
          </p>
        )}
      </Card>

      {/* Module F: Network Capabilities */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-cyan-400" />
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">F. Network Capability</h2>
          </div>
          <button
            type="button"
            onClick={() => void loadCapabilities()}
            disabled={capLoading}
            className="rounded-lg border border-[var(--border-subtle)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {capLoading ? 'Detecting...' : 'Re-check Capabilities'}
          </button>
        </div>

        {capReport && (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {capReport.items.map((item) => (
              <div key={item.id} className="surface-elevated rounded-xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                    {item.status === 'supported' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 text-slate-400" />
                    )}
                    {item.label}
                  </span>
                  <StatusBadge
                    tone={
                      item.classification === 'browser-reported'
                        ? 'violet'
                        : item.status === 'supported'
                          ? 'emerald'
                          : 'slate'
                    }
                  >
                    {item.classification === 'browser-reported'
                      ? 'Browser Hint'
                      : item.status === 'supported'
                        ? 'Verified'
                        : 'Unavailable'}
                  </StatusBadge>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">{item.detail}</p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
