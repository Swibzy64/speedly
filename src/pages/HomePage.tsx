import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Gauge,
  Lock,
  Play,
  RotateCcw,
  Server,
  Share2,
  ShieldCheck,
  Sliders,
  Square,
  WifiOff,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { StatusBadge } from '../components/common/StatusBadge';
import { LiveMetricsGrid } from '../components/speedtest/LiveMetricsGrid';
import { LiveThroughputChart } from '../components/speedtest/LiveThroughputChart';
import { ShareCardModal } from '../components/speedtest/ShareCardModal';
import { Speedometer } from '../components/speedtest/Speedometer';
import { useServers } from '../hooks/useServers';
import { useSettings } from '../hooks/useSettings';
import { useSpeedTest } from '../hooks/useSpeedTest';
import { formatMs } from '../utils/format';

export const HomePage: React.FC = () => {
  const { state, isRunning, startTest, cancelTest } = useSpeedTest();
  const { selectedServer, healthMap, checkingHealth, refreshHealth } = useServers();
  const { settings } = useSettings();
  const [shareOpen, setShareOpen] = useState(false);

  const selectedHealth = selectedServer ? healthMap[selectedServer.id] : undefined;
  const serverOnline = selectedHealth?.status === 'online' || selectedHealth?.status === 'degraded';

  const differentiators = [
    {
      icon: Activity,
      title: 'Loaded-Latency & Bufferbloat Insight',
      description:
        'A fast headline download number means little if video calls stall during uploads. Speedly probes RTT under active download and upload saturation.',
    },
    {
      icon: Gauge,
      title: 'Transparent 0–100 Scoring',
      description:
        'Every Speedly Score publishes its exact weights and math. If insufficient telemetry exists, Speedly refuses to invent an arbitrary rating.',
    },
    {
      icon: Lock,
      title: 'Privacy-First By Architecture',
      description:
        'No ad-tech trackers, no silent IP leaks in shared result cards, and local-first IndexedDB history under your control.',
    },
    {
      icon: ShieldCheck,
      title: 'Honest Browser Methodology',
      description:
        'Clearly separates directly measured HTTP/DoH/WebRTC telemetry from browser-reported heuristics and hardware-inaccessible metrics.',
    },
  ];

  return (
    <div className="space-y-14">
      {/* Hero & Live Speedometer */}
      <section className="pt-4">
        <div className="mx-auto max-w-3xl text-center">
          <StatusBadge tone="cyan" dot>
            Internet Intelligence &amp; Network Diagnostics
          </StatusBadge>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl">
            Understand your internet.
          </h1>
          <p className="mt-3 text-base text-[var(--text-secondary)] sm:text-lg">
            Measure, analyze and understand every aspect of your connection.
          </p>
        </div>

        {/* Main Interactive Test Console */}
        <Card className="mx-auto mt-8 max-w-5xl border-cyan-400/20 p-6 sm:p-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            {/* Speedometer Column */}
            <div className="flex flex-col items-center lg:col-span-5">
              <Speedometer
                phase={state.phase}
                currentSpeedMbps={state.currentSpeedMbps}
                progressPct={state.progressPct}
                unit={settings.speedUnit}
                statusMessage={state.statusMessage}
              />

              {/* Primary Test Action */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                {!isRunning ? (
                  <button
                    type="button"
                    onClick={() => void startTest()}
                    className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-400 px-7 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
                  >
                    {state.phase === 'complete' ? (
                      <>
                        <RotateCcw className="h-4 w-4" />
                        Repeat Test
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 fill-current" />
                        Start Test
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={cancelTest}
                    className="inline-flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-6 py-3 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                  >
                    <Square className="h-4 w-4 fill-current" />
                    Cancel Test
                  </button>
                )}

                {state.result && (
                  <>
                    <Link
                      to="/test"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3 text-sm font-medium text-[var(--text-primary)] hover:border-cyan-400/40"
                    >
                      Deep Analysis
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setShareOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-violet-400/35 bg-violet-500/15 px-4 py-3 text-sm font-medium text-violet-300 hover:bg-violet-500/25"
                    >
                      <Share2 className="h-4 w-4" />
                      Share
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Right Telemetry & Server Panel */}
            <div className="space-y-5 lg:col-span-7">
              {/* Server & Connection Bar */}
              <div className="surface-elevated flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-400">
                    <Server className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[var(--text-secondary)]">Selected Test Server</div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {selectedServer ? `${selectedServer.name} — ${selectedServer.city}` : 'No server configured'}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {selectedServer ? (
                    <StatusBadge
                      tone={
                        checkingHealth
                          ? 'cyan'
                          : serverOnline
                            ? 'emerald'
                            : selectedHealth?.status === 'offline'
                              ? 'rose'
                              : 'amber'
                      }
                      dot
                    >
                      {checkingHealth
                        ? 'Probing...'
                        : selectedHealth?.status === 'online'
                          ? `Online (${formatMs(selectedHealth.latencyMs, 0)})`
                          : selectedHealth?.status === 'degraded'
                            ? `Degraded (${formatMs(selectedHealth.latencyMs, 0)})`
                            : 'Offline'}
                    </StatusBadge>
                  ) : (
                    <StatusBadge tone="amber" dot>
                      Unconfigured
                    </StatusBadge>
                  )}

                  <Link
                    to="/servers"
                    className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-cyan-400/40 hover:text-[var(--text-primary)]"
                  >
                    Change
                  </Link>
                </div>
              </div>

              {/* Error or Missing Backend Notice */}
              {state.error && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-xl border border-rose-400/35 bg-rose-500/10 p-4 text-sm text-rose-200 [.light_&]:text-rose-800"
                >
                  <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                  <div className="space-y-1">
                    <div className="font-semibold">Unable to complete speed measurement</div>
                    <p className="text-xs opacity-90">{state.error}</p>
                  </div>
                </div>
              )}

              {!state.error && (!selectedServer || selectedHealth?.status === 'offline') && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200 [.light_&]:text-amber-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div className="space-y-1.5">
                    <p className="font-semibold">Speed-test backend node required for bandwidth tests</p>
                    <p className="opacity-90">
                      Speedly separates static Netlify frontend hosting from high-bandwidth test nodes. Configure or add a
                      LibreSpeed-compatible server on the{' '}
                      <Link to="/servers" className="underline font-semibold">
                        Servers page
                      </Link>
                      , or start the included local node with{' '}
                      <code className="rounded bg-black/30 px-1.5 py-0.5 font-mono">npm run dev:backend</code> and{' '}
                      <button type="button" onClick={() => void refreshHealth()} className="underline font-semibold">
                        re-check health
                      </button>
                      . Meanwhile, IP, DNS, and capability diagnostics work immediately.
                    </p>
                  </div>
                </div>
              )}

              {/* Live Metrics Summary */}
              <LiveMetricsGrid state={state} unit={settings.speedUnit} compact />

              {/* Progress bar + quick actions */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>Progress</span>
                  <span className="font-mono tabular-nums">{state.progressPct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800 [.light_&]:bg-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all duration-200"
                    style={{ width: `${state.progressPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-[var(--text-secondary)]">
                <span>
                  Unit: <strong className="text-[var(--text-primary)]">{settings.speedUnit}</strong> • Streams:{' '}
                  <strong className="text-[var(--text-primary)]">{settings.parallelStreams}</strong> • Duration:{' '}
                  <strong className="text-[var(--text-primary)]">{settings.testDurationSeconds}s/phase</strong>
                </span>
                <Link to="/settings" className="inline-flex items-center gap-1 text-cyan-400 hover:underline">
                  <Sliders className="h-3.5 w-3.5" />
                  Tune test parameters
                </Link>
              </div>
            </div>
          </div>

          {/* Show live charts immediately once samples arrive */}
          {(state.downloadSamples.length > 0 || state.uploadSamples.length > 0 || state.latencySamples.length > 0) && (
            <div className="mt-8 border-t border-[var(--border-subtle)] pt-6">
              <LiveThroughputChart
                downloadSamples={state.downloadSamples}
                uploadSamples={state.uploadSamples}
                latencySamples={state.latencySamples}
                unit={settings.speedUnit}
              />
            </div>
          )}
        </Card>
      </section>

      {/* Why Speedly Is Different */}
      <section className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
              Why Speedly is different
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Built for network engineers and curious users who want real signal instead of marketing gauges.
            </p>
          </div>
          <Link
            to="/diagnostics"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-400 hover:underline"
          >
            Explore Network Diagnostics
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {differentiators.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="flex flex-col justify-between">
                <div>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{item.description}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {shareOpen && state.result && (
        <ShareCardModal result={state.result} unit={settings.speedUnit} onClose={() => setShareOpen(false)} />
      )}
    </div>
  );
};
