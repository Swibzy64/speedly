import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { Card } from '../components/common/Card';
import { StatusBadge } from '../components/common/StatusBadge';
import { useSettings } from '../hooks/useSettings';
import { fetchSharedResult, type SanitizedShareRecord } from '../services/shareService';
import { formatDateTime, formatMs, formatSpeedWithUnit } from '../utils/format';

export const ShareResultPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { settings } = useSettings();
  const [record, setRecord] = useState<SanitizedShareRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setError('Missing result ID.');
      setLoading(false);
      return;
    }
    const apiParam = searchParams.get('api');
    setLoading(true);
    fetchSharedResult(id, apiParam)
      .then((data) => {
        setRecord(data);
        setError(null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load shared report.');
      })
      .finally(() => setLoading(false));
  }, [id, searchParams]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">Shared Speedly Report</h1>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-400">
            <ShieldCheck className="h-4 w-4" />
            Sanitized public card — client IP address excluded.
          </p>
        </div>
        <Link to="/test" className="rounded-xl bg-cyan-400 px-4 py-2 text-xs font-bold text-slate-950">
          Run Your Own Test
        </Link>
      </div>

      {loading && <Card className="py-10 text-center text-sm text-[var(--text-secondary)]">Loading report...</Card>}

      {error && (
        <Card className="border-rose-400/35 bg-rose-500/10 text-sm text-rose-300">
          {error}
        </Card>
      )}

      {record && (
        <Card className="space-y-6 border-cyan-400/30 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <StatusBadge tone="cyan">Report ID: {record.id}</StatusBadge>
            <span className="font-mono text-xs text-[var(--text-secondary)]">{formatDateTime(record.timestamp)}</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="surface-elevated rounded-xl p-4">
              <div className="text-xs uppercase text-[var(--text-secondary)]">Download</div>
              <div className="mt-1 font-mono text-2xl font-bold text-cyan-400">
                {formatSpeedWithUnit(record.downloadMbps, settings.speedUnit)}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                Peak {formatSpeedWithUnit(record.downloadMaxMbps, settings.speedUnit)}
              </div>
            </div>

            <div className="surface-elevated rounded-xl p-4">
              <div className="text-xs uppercase text-[var(--text-secondary)]">Upload</div>
              <div className="mt-1 font-mono text-2xl font-bold text-violet-400">
                {formatSpeedWithUnit(record.uploadMbps, settings.speedUnit)}
              </div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                Peak {formatSpeedWithUnit(record.uploadMaxMbps, settings.speedUnit)}
              </div>
            </div>

            <div className="surface-elevated rounded-xl p-4">
              <div className="text-xs uppercase text-[var(--text-secondary)]">Latency &amp; Jitter</div>
              <div className="mt-1 font-mono text-2xl font-bold text-sky-400">{formatMs(record.pingIdleMs)}</div>
              <div className="mt-1 text-xs text-[var(--text-secondary)]">
                Jitter {formatMs(record.jitterAvgMs)}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-4 text-sm">
            <div>
              Speedly Score:{' '}
              <strong className="font-mono text-cyan-400">
                {record.score ? `${record.score.overall}/100 (${record.score.rating})` : 'N/A'}
              </strong>
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              Server: {record.serverName} ({record.serverLocation})
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
