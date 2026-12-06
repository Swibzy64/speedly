import React, { useState } from 'react';
import { Check, Copy, Download, Link2, Share2, ShieldCheck, X } from 'lucide-react';
import type { SpeedUnit } from '../../types/settings';
import type { SpeedTestResult } from '../../types/speedtest';
import {
  buildSummaryText,
  generateResultCardPng,
  publishSharedResult,
  resolveShareApiBase,
} from '../../services/shareService';
import { formatDateTime, formatMs, formatSpeedWithUnit } from '../../utils/format';

interface ShareCardModalProps {
  result: SpeedTestResult;
  unit: SpeedUnit;
  onClose: () => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({ result, unit, onClose }) => {
  const [copiedText, setCopiedText] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [downloadingImg, setDownloadingImg] = useState(false);

  const apiAvailable = Boolean(resolveShareApiBase(result.server.baseUrl));

  const handleCopySummary = async () => {
    await navigator.clipboard.writeText(buildSummaryText(result, unit));
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  const handleDownloadPng = async () => {
    setDownloadingImg(true);
    try {
      const blob = await generateResultCardPng(result, unit);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `speedly-report-${result.id}.png`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingImg(false);
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: 'Speedly Connection Report',
        text: buildSummaryText(result, unit),
        url: shareUrl || undefined,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleCreateLink = async () => {
    setPublishing(true);
    setShareError(null);
    try {
      const created = await publishSharedResult(result, result.server.baseUrl);
      setShareUrl(created.shareUrl);
      await navigator.clipboard.writeText(created.shareUrl);
    } catch (err) {
      setShareError(err instanceof Error ? err.message : 'Failed to create shareable link.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Share Speedly Result"
    >
      <div className="surface-card relative w-full max-w-xl rounded-2xl p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close share dialog"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-slate-500/15 hover:text-[var(--text-primary)]"
        >
          <X className="h-5 w-5" />
        </button>

        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Share Result Card</h2>
        <p className="mt-1 flex items-center gap-1.5 text-xs text-emerald-400">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          Privacy-safe: your IP address and precise location are never included in shared cards.
        </p>

        {/* Live card preview */}
        <div className="mt-4 rounded-xl border border-cyan-400/30 bg-[#060916] p-5 text-slate-100">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-display font-bold tracking-wide text-cyan-400">SPEEDLY</span>
            <span className="font-mono">{formatDateTime(result.timestamp)}</span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-400">Download</div>
              <div className="mt-1 font-mono text-lg font-bold text-cyan-300">
                {formatSpeedWithUnit(result.download.finalMbps, unit)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-400">Upload</div>
              <div className="mt-1 font-mono text-lg font-bold text-violet-300">
                {formatSpeedWithUnit(result.upload.finalMbps, unit)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
              <div className="text-[10px] font-semibold uppercase text-slate-400">Ping / Jitter</div>
              <div className="mt-1 font-mono text-sm font-bold text-sky-300">
                {formatMs(result.latency.idleMs)} / {formatMs(result.latency.jitterAvgMs)}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
            <span>
              Speedly Score:{' '}
              <strong className="font-mono text-cyan-300">
                {result.score ? `${result.score.overall}/100 (${result.score.rating})` : 'N/A'}
              </strong>
            </span>
            <span className="text-slate-400">
              {result.server.name} • {result.server.city}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-cyan-400/50"
          >
            {copiedText ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4 text-cyan-400" />}
            {copiedText ? 'Copied Summary' : 'Copy Result'}
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            disabled={downloadingImg}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {downloadingImg ? 'Rendering PNG...' : 'Download Image'}
          </button>

          {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:border-violet-400/50"
            >
              <Share2 className="h-4 w-4 text-violet-400" />
              Share
            </button>
          )}

          {apiAvailable && (
            <button
              type="button"
              onClick={handleCreateLink}
              disabled={publishing}
              className="inline-flex items-center gap-2 rounded-xl border border-violet-400/40 bg-violet-400/15 px-4 py-2 text-sm font-medium text-violet-300 hover:bg-violet-400/25 disabled:opacity-60"
            >
              <Link2 className="h-4 w-4" />
              {publishing ? 'Publishing...' : 'Generate Share Link'}
            </button>
          )}
        </div>

        {shareUrl && (
          <div className="mt-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-xs text-emerald-300">
            Shareable link created and copied to clipboard:{' '}
            <a href={shareUrl} className="underline break-all">
              {shareUrl}
            </a>
          </div>
        )}

        {shareError && (
          <div className="mt-3 rounded-xl border border-rose-400/30 bg-rose-400/10 p-3 text-xs text-rose-300">
            {shareError}
          </div>
        )}
      </div>
    </div>
  );
};
