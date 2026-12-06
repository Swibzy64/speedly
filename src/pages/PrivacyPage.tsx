import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { Card } from '../components/common/Card';
import { ENV_CONFIG } from '../config/env';

export const PrivacyPage: React.FC = () => {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-8 w-8 text-cyan-400" />
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Privacy Policy</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Effective / Last Updated: {ENV_CONFIG.operator.privacyUpdated}
          </p>
        </div>
      </div>

      <Card className="space-y-4 text-sm leading-relaxed text-[var(--text-secondary)]">
        <section className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">1. Operator Information</h2>
          <p>
            This instance of Speedly is operated by <strong className="text-[var(--text-primary)]">{ENV_CONFIG.operator.name}</strong>.
            Privacy inquiries can be directed to{' '}
            <span className="font-mono text-cyan-400">{ENV_CONFIG.operator.contactEmail}</span>. (Operators: configure
            these fields via <code className="font-mono">VITE_OPERATOR_NAME</code>,{' '}
            <code className="font-mono">VITE_CONTACT_EMAIL</code>, and{' '}
            <code className="font-mono">VITE_PRIVACY_UPDATED</code>.)
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">2. Local-First Data Storage</h2>
          <p>
            Speedly does not require an account and does not embed advertising or third-party analytics trackers. Test
            results, user preferences, and custom server entries are stored locally in your browser via IndexedDB and
            localStorage. You can disable history storage or clear all saved records at any time in Settings.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            3. Network Requests During Tests &amp; Diagnostics
          </h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Speed Test Nodes:</strong> Throughput and RTT probes connect directly to the speed-test server you
              select. That server naturally observes your connection IP at the TCP/HTTP transport layer while serving
              test payloads.
            </li>
            <li>
              <strong>ISP &amp; IP Diagnostics:</strong> When you open ISP Information or Diagnostics (or opt in to
              saving ISP labels in Settings), your browser queries public HTTPS endpoints (such as{' '}
              <code className="font-mono">ipwho.is</code>, <code className="font-mono">ipapi.co</code>, and{' '}
              <code className="font-mono">api.ipify.org</code>) and DNS-over-HTTPS resolvers (Cloudflare and Google) to
              resolve your public IP, ASN, and PTR records.
            </li>
          </ul>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            4. Shared Result Cards &amp; Links
          </h2>
          <p>
            Generated PNG result cards, clipboard summaries, and optional shared links explicitly exclude your public IP
            address and precise geographic coordinates. Only aggregate metrics (download, upload, ping, jitter, Speedly
            Score, timestamp, and test server location) are included.
          </p>
        </section>
      </Card>
    </div>
  );
};
