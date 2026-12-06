import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Info,
  Play,
  RotateCcw,
  Server,
  Share2,
  Square,
  WifiOff,
} from 'lucide-react';
import { Card } from '../components/common/Card';
import { StatusBadge } from '../components/common/StatusBadge';
import { LiveMetricsGrid } from '../components/speedtest/LiveMetricsGrid';
import { LiveThroughputChart } from '../components/speedtest/LiveThroughputChart';
import { ScoreGauge } from '../components/speedtest/ScoreGauge';
import { ShareCardModal } from '../components/speedtest/ShareCardModal';
import { Speedometer } from '../components/speedtest/Speedometer';
import { useServers } from '../hooks/useServers';
import { useSettings } from '../hooks/useSettings';
import { useSpeedTest } from '../hooks/useSpeedTest';
import { formatBytes, formatDateTime, formatMs, formatSpeedWithUnit } from '../utils/format';

export const SpeedTestPage: React.FC = () => {
  const { state, isRunning, startTest, cancelTest } = useSpeedTest();
  const { selectedServer, healthMap } = useServers();
  const { settings } = useSettings();
  const [shareOpen, setShareOpen] = useState(false);

  const selectedHealth = selectedServer ? healthMap[selectedServer.id] : undefined;
  const result = state.result;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Speed Test Cockpit</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Multi-stream throughput, idle &amp; loaded latency, jitter, and connection stability telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isRunning ? (
            <button
              type="button"
              onClick={() => void startTest()}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300"
            >
              {result ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
              {result ? 'Repeat Test' : 'Start Test'}
            </button>
          ) : (
            <button
              type="button"
              onClick={cancelTest}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-5 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/25"
            >
              <Square className="h-4 w-4 fill-current" />
              Cancel Test
            </button>
          )}

          {result && (
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-violet-400/40 bg-violet-500/15 px-4 py-2.5 text-sm font-semibold text-violet-300 hover:bg-violet-500/25"
            >
              <Share2 className="h-4 w-4" />
              Share Result
            </button>
          )}
        </div>
      </div>

      {/* Server Bar */}
      <Card className="flex flex-wrap items-center justify-between gap-4 py-3.5">
        <div className="flex items-center gap-3">
          <Server className="h-5 w-5 text-cyan-400" />
          <div className="text-sm">
            <span className="text-[var(--text-secondary)]">Target Node: </span>
            <strong className="text-[var(--text-primary)]">
              {selectedServer ? `${selectedServer.name} (${selectedServer.city}, ${selectedServer.country})` : 'None'}
            </strong>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {selectedHealth && (
            <StatusBadge tone={selectedHealth.status === 'online' ? 'emerald' : 'rose'} dot>
              {selectedHealth.status.toUpperCase()}
              {selectedHealth.latencyMs !== null ? ` • ${formatMs(selectedHealth.latencyMs, 0)}` : ''}
            </StatusBadge>
          )}
          <Link to="/servers" className="text-xs font-semibold text-cyan-400 hover:underline">
            Switch Server
          </Link>
        </div>
      </Card>

      {state.error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border border-rose-400/35 bg-rose-500/10 p-4 text-sm text-rose-200 [.light_&]:text-rose-800"
        >
          <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          <div>
            <div className="font-semibold">Measurement Error</div>
            <p className="mt-0.5 text-xs">{state.error}</p>
          </div>
        </div>
      )}

      {/* Gauge + Live Stats */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="flex flex-col items-center justify-center lg:col-span-4">
          <Speedometer
            phase={state.phase}
            currentSpeedMbps={state.currentSpeedMbps}
            progressPct={state.progressPct}
            unit={settings.speedUnit}
            statusMessage={state.statusMessage}
          />
          <div className="mt-4 w-full space-y-1.5">
            <div className="flex justify-between text-xs text-[var(--text-secondary)]">
              <span>Test Progress</span>
              <span className="font-mono tabular-nums">{state.progressPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800 [.light_&]:bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-500 transition-all"
                style={{ width: `${state.progressPct}%` }}
              />
            </div>
          </div>
        </Card>

        <div className="flex flex-col justify-between gap-4 lg:col-span-8">
          <LiveMetricsGrid state={state} unit={settings.speedUnit} />

          {/* Live min/avg/max & loaded latency summary */}
          <Card elevated className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <div className="text-xs text-[var(--text-secondary)]">DL Min / Avg / Max</div>
              <div className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                {formatSpeedWithUnit(state.downloadMinMbps, settings.speedUnit)} /{' '}
                {formatSpeedWithUnit(state.downloadAvgMbps, settings.speedUnit)} /{' '}
                {formatSpeedWithUnit(state.downloadMaxMbps, settings.speedUnit)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-secondary)]">UL Avg / Max</div>
              <div className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                {formatSpeedWithUnit(state.uploadAvgMbps, settings.speedUnit)} /{' '}
                {formatSpeedWithUnit(state.uploadMaxMbps, settings.speedUnit)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-secondary)]">Ping Min / Avg / Max</div>
              <div className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                {formatMs(state.pingMinMs)} / {formatMs(state.pingAvgMs)} / {formatMs(state.pingMaxMs)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[var(--text-secondary)]">Loaded Ping (DL / UL)</div>
              <div className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]">
                {formatMs(state.pingDownloadLoadedMs)} / {formatMs(state.pingUploadLoadedMs)}
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Live Graphs */}
      <LiveThroughputChart
        downloadSamples={state.downloadSamples}
        uploadSamples={state.uploadSamples}
        latencySamples={state.latencySamples}
        unit={settings.speedUnit}
      />

      {/* Completed Result Deep Breakdown */}
      {result && (
        <div className="space-y-6">
          <ScoreGauge score={result.score} />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {/* Bufferbloat */}
            <Card>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Bufferbloat Assessment
                </h3>
                <StatusBadge
                  tone={
                    result.bufferbloat.grade === 'A+' || result.bufferbloat.grade === 'A'
                      ? 'emerald'
                      : result.bufferbloat.grade === 'B'
                        ? 'cyan'
                        : 'amber'
                  }
                >
                  Grade {result.bufferbloat.grade}
                </StatusBadge>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div className="surface-elevated rounded-lg p-2.5">
                  <div className="text-[var(--text-secondary)]">Idle</div>
                  <div className="mt-0.5 font-mono font-semibold">{formatMs(result.bufferbloat.idleMs)}</div>
                </div>
                <div className="surface-elevated rounded-lg p-2.5">
                  <div className="text-[var(--text-secondary)]">DL Delta</div>
                  <div className="mt-0.5 font-mono font-semibold">
                    {result.bufferbloat.downloadDeltaMs !== null ? `+${formatMs(result.bufferbloat.downloadDeltaMs)}` : '—'}
                  </div>
                </div>
                <div className="surface-elevated rounded-lg p-2.5">
                  <div className="text-[var(--text-secondary)]">UL Delta</div>
                  <div className="mt-0.5 font-mono font-semibold">
                    {result.bufferbloat.uploadDeltaMs !== null ? `+${formatMs(result.bufferbloat.uploadDeltaMs)}` : '—'}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                {result.bufferbloat.explanation}
              </p>
            </Card>

            {/* HTTP Probe Reliability (Packet Loss caveat) */}
            <Card>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">
                  Probe Loss &amp; Reliability
                </h3>
                <StatusBadge tone={result.packetProbe.failed === 0 ? 'emerald' : 'amber'}>
                  {result.packetProbe.lossPct !== null ? `${result.packetProbe.lossPct}% failed` : 'N/A'}
                </StatusBadge>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div className="surface-elevated rounded-lg p-2.5">
                  <div className="text-[var(--text-secondary)]">Probes Sent</div>
                  <div className="mt-0.5 font-mono font-semibold">{result.packetProbe.sent}</div>
                </div>
                <div className="surface-elevated rounded-lg p-2.5">
                  <div className="text-[var(--text-secondary)]">Succeeded</div>
                  <div className="mt-0.5 font-mono font-semibold text-emerald-400">
                    {result.packetProbe.succeeded}
                  </div>
                </div>
                <div className="surface-elevated rounded-lg p-2.5">
                  <div className="text-[var(--text-secondary)]">Failed</div>
                  <div className="mt-0.5 font-mono font-semibold text-rose-400">{result.packetProbe.failed}</div>
                </div>
              </div>
              <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                {result.packetProbe.methodologyNote}
              </p>
            </Card>

            {/* Session Metadata */}
            <Card>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-[var(--text-primary)]">Test Telemetry</h3>
                <StatusBadge tone="cyan">{result.connectionStatus}</StatusBadge>
              </div>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">Timestamp</dt>
                  <dd className="font-mono text-[var(--text-primary)]">{formatDateTime(result.timestamp)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">Duration</dt>
                  <dd className="font-mono text-[var(--text-primary)]">{result.durationSeconds}s</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">Data Transferred</dt>
                  <dd className="font-mono text-[var(--text-primary)]">
                    ↓ {formatBytes(result.download.totalBytes)} / ↑ {formatBytes(result.upload.totalBytes)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--text-secondary)]">Server</dt>
                  <dd className="text-[var(--text-primary)]">
                    {result.server.name} ({result.server.city})
                  </dd>
                </div>
              </dl>
            </Card>
          </div>
        </div>
      )}

      {!result && state.phase === 'idle' && (
        <Card className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
          <AlertCircle className="h-4 w-4 shrink-0 text-cyan-400" />
          Click <strong>Start Test</strong> to measure genuine idle latency, multi-stream download, upload, loaded-latency
          bufferbloat, and Speedly Score against your selected server.
        </Card>
      )}

      {shareOpen && result && (
        <ShareCardModal result={result} unit={settings.speedUnit} onClose={() => setShareOpen(false)} />
      )}
    </div>
  );
};
