import React, { useCallback, useEffect, useState } from 'react';
import { Globe, Info, Network, RefreshCw, ShieldAlert } from 'lucide-react';
import { Card } from '../components/common/Card';
import { StatusBadge } from '../components/common/StatusBadge';
import { useHistory } from '../hooks/useHistory';
import { useSettings } from '../hooks/useSettings';
import { fetchIpInformation } from '../services/ipService';
import type { IpInfo } from '../types/diagnostics';
import { formatSpeedWithUnit } from '../utils/format';

export const IspPage: React.FC = () => {
  const [info, setInfo] = useState<IpInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { settings, updateSettings } = useSettings();
  const { results } = useHistory();

  const [dlInput, setDlInput] = useState(
    settings.subscribedDownloadMbps !== null ? String(settings.subscribedDownloadMbps) : '',
  );
  const [ulInput, setUlInput] = useState(
    settings.subscribedUploadMbps !== null ? String(settings.subscribedUploadMbps) : '',
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchIpInformation();
      setInfo(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resolve ISP information.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const latestTest = results[0] || null;

  const handleSavePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const dl = dlInput.trim() ? Number(dlInput) : null;
    const ul = ulInput.trim() ? Number(ulInput) : null;
    updateSettings({
      subscribedDownloadMbps: dl && Number.isFinite(dl) && dl > 0 ? dl : null,
      subscribedUploadMbps: ul && Number.isFinite(ul) && ul > 0 ? ul : null,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">ISP Information</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Autonomous system details, IPv4/IPv6 presence, reverse DNS, and optional comparison against your plan.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-cyan-400/50"
        >
          <RefreshCw className={`h-4 w-4 text-cyan-400 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Querying...' : 'Refresh ISP Data'}
        </button>
      </div>

      {/* Privacy Notice */}
      <Card className="border-cyan-400/25 bg-cyan-500/5">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
          <div className="space-y-1 text-xs text-[var(--text-secondary)]">
            <div className="font-semibold text-[var(--text-primary)]">Privacy Notice</div>
            <p>
              This page displays your public network metadata locally in your browser by querying public IP intelligence
              endpoints ({info?.provider || 'ipwho.is / ipapi.co'}) and Cloudflare DNS-over-HTTPS for PTR records.
              Speedly never includes your IP address or city in exported share cards.
            </p>
          </div>
        </div>
      </Card>

      {error && (
        <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-4 text-sm text-rose-300">{error}</div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[
          { label: 'ISP / Network Provider', value: info?.isp || 'Unavailable', icon: Network },
          { label: 'Organization', value: info?.org || 'Unavailable', icon: Network },
          { label: 'Autonomous System (ASN)', value: info?.asn || 'Unavailable', icon: Globe },
          { label: 'Public IPv4', value: info?.ipv4 || 'Not detected', icon: Globe },
          { label: 'Public IPv6', value: info?.ipv6 || 'Not detected', icon: Globe },
          { label: 'Reverse DNS (PTR)', value: info?.reverseDns || 'No PTR record found', icon: Globe },
          {
            label: 'Approximate Country',
            value: info?.country ? `${info.country}${info.countryCode ? ` (${info.countryCode})` : ''}` : 'Unavailable',
            icon: Globe,
          },
          { label: 'Approximate City / Region', value: [info?.city, info?.region].filter(Boolean).join(', ') || 'Unavailable', icon: Globe },
          { label: 'Network Timezone', value: info?.timezone || 'Unavailable', icon: Globe },
        ].map((item) => (
          <Card key={item.label} className="space-y-1.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {item.label}
            </div>
            <div className="break-all font-mono text-base font-semibold text-[var(--text-primary)]">
              {loading ? 'Resolving...' : item.value}
            </div>
          </Card>
        ))}
      </div>

      {/* IPv4 / IPv6 Availability Pills */}
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">IP Protocol Availability</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Verified using dedicated IPv4 (api.ipify.org) and IPv6 (api6.ipify.org) HTTPS probes.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <StatusBadge tone={info?.ipv4 ? 'emerald' : 'slate'} dot>
            IPv4: {info?.ipv4 ? 'Available' : 'Unavailable'}
          </StatusBadge>
          <StatusBadge tone={info?.ipv6 ? 'emerald' : 'slate'} dot>
            IPv6: {info?.ipv6 ? 'Available' : 'Unavailable'}
          </StatusBadge>
        </div>
      </Card>

      {/* User-Supplied Plan Comparison (never guessed!) */}
      <Card>
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-violet-400" />
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Compare Against Your Subscribed Plan (Optional)
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Speedly cannot know your contracted internet tier from an ISP lookup alone. If you supply your advertised
              plan speeds below, Speedly compares your latest test result against them locally.
            </p>
          </div>
        </div>

        <form onSubmit={handleSavePlan} className="mt-4 flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Subscribed Download (Mbps)
            </label>
            <input
              type="number"
              min="1"
              step="any"
              value={dlInput}
              onChange={(e) => setDlInput(e.target.value)}
              placeholder="e.g. 500"
              className="mt-1 w-44 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)]">
              Subscribed Upload (Mbps)
            </label>
            <input
              type="number"
              min="1"
              step="any"
              value={ulInput}
              onChange={(e) => setUlInput(e.target.value)}
              placeholder="e.g. 100"
              className="mt-1 w-44 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-violet-500 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-400"
          >
            Save Plan Reference
          </button>
        </form>

        {latestTest && (settings.subscribedDownloadMbps || settings.subscribedUploadMbps) && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {settings.subscribedDownloadMbps && (
              <div className="surface-elevated rounded-xl p-4">
                <div className="text-xs text-[var(--text-secondary)]">Download Delivery Ratio</div>
                <div className="mt-1 font-mono text-xl font-bold text-cyan-400">
                  {Math.round((latestTest.download.finalMbps / settings.subscribedDownloadMbps) * 100)}% of plan
                </div>
                <div className="mt-1 text-xs text-[var(--text-secondary)]">
                  Measured {formatSpeedWithUnit(latestTest.download.finalMbps, settings.speedUnit)} vs{' '}
                  {formatSpeedWithUnit(settings.subscribedDownloadMbps, settings.speedUnit)} advertised
                </div>
              </div>
            )}
            {settings.subscribedUploadMbps && (
              <div className="surface-elevated rounded-xl p-4">
                <div className="text-xs text-[var(--text-secondary)]">Upload Delivery Ratio</div>
                <div className="mt-1 font-mono text-xl font-bold text-violet-400">
                  {Math.round((latestTest.upload.finalMbps / settings.subscribedUploadMbps) * 100)}% of plan
                </div>
                <div className="mt-1 text-xs text-[var(--text-secondary)]">
                  Measured {formatSpeedWithUnit(latestTest.upload.finalMbps, settings.speedUnit)} vs{' '}
                  {formatSpeedWithUnit(settings.subscribedUploadMbps, settings.speedUnit)} advertised
                </div>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
};
