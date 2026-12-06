import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, Gauge, Lock, Mail, Server, Waves } from 'lucide-react';
import { Card } from '../components/common/Card';
import { ENV_CONFIG } from '../config/env';

export const AboutPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">About Speedly</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Engineering transparency, measurement methodology, and network diagnostics fundamentals.
        </p>
      </div>

      <Card className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">What Speedly Is</h2>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          Speedly is an internet intelligence and network diagnostics web platform built to go beyond single-number
          speed gauges. It pairs a static React + TypeScript frontend with a dedicated LibreSpeed-compatible testing
          node architecture so high-bandwidth streams never run through static CDN hosting.
        </p>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="space-y-2.5">
          <div className="flex items-center gap-2 text-cyan-400">
            <Gauge className="h-5 w-5" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">How Speed Tests Work</h2>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Speedly opens parallel HTTP streams against your selected testing node. Download transfers stream
            cryptographically random, incompressible bytes so TLS or proxy compression cannot inflate results. Upload
            transfers post random binary buffers via <code className="font-mono">XMLHttpRequest.upload.onprogress</code>{' '}
            to capture live wire-level progress.
          </p>
        </Card>

        <Card className="space-y-2.5">
          <div className="flex items-center gap-2 text-violet-400">
            <Server className="h-5 w-5" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              How Measurements Are Calculated
            </h2>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Live samples are collected roughly every 200 ms. Speedly reports raw minimum, average, and peak throughput,
            plus a sustained final rate calculated as a trimmed mean after discarding the initial TCP slow-start ramp
            period. Latency and jitter are computed directly from <code className="font-mono">performance.now()</code>{' '}
            timestamps.
          </p>
        </Card>

        <Card className="space-y-2.5">
          <div className="flex items-center gap-2 text-sky-400">
            <Activity className="h-5 w-5" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">Why Latency Matters</h2>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Latency (round-trip time in milliseconds) governs how responsive interactive applications feel—web
            navigation, SSH, gaming, and voice/video conferencing. High bandwidth cannot compensate for high latency.
          </p>
        </Card>

        <Card className="space-y-2.5">
          <div className="flex items-center gap-2 text-emerald-400">
            <Waves className="h-5 w-5" />
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">What Jitter Means</h2>
          </div>
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Jitter measures the variation between consecutive round-trip latency samples (|RTTᵢ − RTTᵢ₋₁|). High jitter
            forces audio and video calls to enlarge playback buffers, creating robotic audio or sudden freezes.
          </p>
        </Card>
      </div>

      <Card className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">What Bufferbloat Means</h2>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          Bufferbloat happens when oversized queues in a modem, router, or ISP link hold onto packets during heavy
          downloads or uploads instead of dropping or pacing them early. Speedly measures{' '}
          <strong>loaded latency</strong> by running RTT probes concurrently while your connection is saturated and
          comparing them against idle ping. Because browser JavaScript operates over HTTPS rather than inspecting router
          hardware directly, Speedly reports observed end-to-end latency inflation without claiming direct router queue
          visibility.
        </p>
      </Card>

      <Card className="space-y-3">
        <div className="flex items-center gap-2 text-cyan-400">
          <Lock className="h-5 w-5" />
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">How Speedly Protects Privacy</h2>
        </div>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          Test history and settings remain inside your browser (IndexedDB and localStorage). Shared result cards strip
          IP addresses and precise client coordinates by design. Review the full{' '}
          <Link to="/privacy" className="text-cyan-400 underline">
            Privacy Policy
          </Link>{' '}
          for details on optional third-party IP/DoH lookups.
        </p>
      </Card>

      {/* Configurable Contact Section */}
      <Card className="space-y-2">
        <div className="flex items-center gap-2 text-violet-400">
          <Mail className="h-5 w-5" />
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Contact &amp; Operator Info</h2>
        </div>
        <dl className="grid grid-cols-1 gap-2 pt-2 text-xs sm:grid-cols-3">
          <div className="surface-elevated rounded-xl p-3">
            <dt className="text-[var(--text-secondary)]">Operator</dt>
            <dd className="mt-1 font-semibold text-[var(--text-primary)]">{ENV_CONFIG.operator.name}</dd>
          </div>
          <div className="surface-elevated rounded-xl p-3">
            <dt className="text-[var(--text-secondary)]">Contact Email</dt>
            <dd className="mt-1 font-mono text-[var(--text-primary)]">{ENV_CONFIG.operator.contactEmail}</dd>
          </div>
          <div className="surface-elevated rounded-xl p-3">
            <dt className="text-[var(--text-secondary)]">Project Repository</dt>
            <dd className="mt-1 break-all font-mono text-cyan-400">{ENV_CONFIG.operator.contactUrl}</dd>
          </div>
        </dl>
        <p className="text-[11px] text-[var(--text-secondary)]">
          Configure <code className="font-mono">VITE_OPERATOR_NAME</code>,{' '}
          <code className="font-mono">VITE_CONTACT_EMAIL</code>, and{' '}
          <code className="font-mono">VITE_CONTACT_URL</code> in your deployment environment variables before publishing.
        </p>
      </Card>
    </div>
  );
};
