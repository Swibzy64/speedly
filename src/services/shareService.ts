import { ENV_CONFIG } from '../config/env';
import type { SpeedUnit } from '../types/settings';
import type { SpeedTestResult } from '../types/speedtest';
import { formatDateTime, formatMs, formatSpeedWithUnit } from '../utils/format';
import { isRecord } from '../utils/validation';

export interface SanitizedShareRecord {
  id: string;
  timestamp: string;
  downloadMbps: number;
  downloadAvgMbps: number;
  downloadMaxMbps: number;
  uploadMbps: number;
  uploadAvgMbps: number;
  uploadMaxMbps: number;
  pingIdleMs: number;
  pingAvgMs: number;
  pingDownloadLoadedMs: number | null;
  pingUploadLoadedMs: number | null;
  jitterAvgMs: number;
  packetLossPct: number | null;
  serverName: string;
  serverLocation: string;
  durationSeconds: number;
  score: {
    overall: number;
    rating: string;
    download: number;
    upload: number;
    latency: number;
    stability: number;
  } | null;
}

/**
 * Strips any IP address or client-identifying metadata before exporting or uploading a public share card.
 */
export function buildSanitizedShareRecord(result: SpeedTestResult): SanitizedShareRecord {
  return {
    id: result.id,
    timestamp: result.timestamp,
    downloadMbps: result.download.finalMbps,
    downloadAvgMbps: result.download.avgMbps,
    downloadMaxMbps: result.download.maxMbps,
    uploadMbps: result.upload.finalMbps,
    uploadAvgMbps: result.upload.avgMbps,
    uploadMaxMbps: result.upload.maxMbps,
    pingIdleMs: result.latency.idleMs,
    pingAvgMs: result.latency.avgMs,
    pingDownloadLoadedMs: result.latency.downloadLoadedMs,
    pingUploadLoadedMs: result.latency.uploadLoadedMs,
    jitterAvgMs: result.latency.jitterAvgMs,
    packetLossPct: result.packetProbe.lossPct,
    serverName: result.server.name,
    serverLocation: `${result.server.city}, ${result.server.country}`,
    durationSeconds: result.durationSeconds,
    score: result.score
      ? {
          overall: result.score.overall,
          rating: result.score.rating,
          download: result.score.download,
          upload: result.score.upload,
          latency: result.score.latency,
          stability: result.score.stability,
        }
      : null,
  };
}

export function buildSummaryText(result: SpeedTestResult, unit: SpeedUnit): string {
  const scorePart = result.score ? `Speedly Score: ${result.score.overall}/100 (${result.score.rating})` : 'Score: N/A';
  return [
    `Speedly Connection Report — ${formatDateTime(result.timestamp)}`,
    `Download: ${formatSpeedWithUnit(result.download.finalMbps, unit)} (Peak ${formatSpeedWithUnit(result.download.maxMbps, unit)})`,
    `Upload: ${formatSpeedWithUnit(result.upload.finalMbps, unit)} (Peak ${formatSpeedWithUnit(result.upload.maxMbps, unit)})`,
    `Idle Ping: ${formatMs(result.latency.idleMs)} | Jitter: ${formatMs(result.latency.jitterAvgMs)}`,
    `Bufferbloat: ${result.bufferbloat.grade}`,
    scorePart,
    `Test Server: ${result.server.name} (${result.server.city}, ${result.server.country})`,
  ].join('\n');
}

export function resolveShareApiBase(serverBaseUrl?: string): string | null {
  if (ENV_CONFIG.resultsApiUrl) return ENV_CONFIG.resultsApiUrl;
  if (serverBaseUrl && serverBaseUrl.startsWith('http')) return serverBaseUrl.replace(/\/+$/, '');
  return null;
}

export async function publishSharedResult(
  result: SpeedTestResult,
  serverBaseUrl?: string,
): Promise<{ id: string; shareUrl: string }> {
  const apiBase = resolveShareApiBase(serverBaseUrl);
  if (!apiBase) {
    throw new Error('No Results API backend configured (set VITE_RESULTS_API_URL or connect a Speedly Node).');
  }

  const sanitized = buildSanitizedShareRecord(result);
  const res = await fetch(`${apiBase}/api/results`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sanitized),
  });

  if (!res.ok) {
    throw new Error(`Share API returned HTTP ${res.status}`);
  }
  const data: unknown = await res.json();
  if (!isRecord(data) || typeof data.id !== 'string') {
    throw new Error('Invalid response from Share API');
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return {
    id: data.id,
    shareUrl: `${origin}/result/${encodeURIComponent(data.id)}?api=${encodeURIComponent(apiBase)}`,
  };
}

export async function fetchSharedResult(id: string, apiOverride?: string | null): Promise<SanitizedShareRecord> {
  const apiBase = apiOverride || ENV_CONFIG.resultsApiUrl;
  if (!apiBase) {
    throw new Error('No Results API URL provided to load this shared report.');
  }
  const res = await fetch(`${apiBase.replace(/\/+$/, '')}/api/results/${encodeURIComponent(id)}`, {
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(res.status === 404 ? 'Shared result not found or expired.' : `HTTP ${res.status}`);
  }
  const raw: unknown = await res.json();
  if (!isRecord(raw) || typeof raw.downloadMbps !== 'number') {
    throw new Error('Malformed shared result payload.');
  }
  return raw as unknown as SanitizedShareRecord;
}

export async function generateResultCardPng(result: SpeedTestResult, unit: SpeedUnit): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Deep space navy background
  const bgGrad = ctx.createLinearGradient(0, 0, 1200, 630);
  bgGrad.addColorStop(0, '#050814');
  bgGrad.addColorStop(0.55, '#0A1024');
  bgGrad.addColorStop(1, '#0F1631');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle grid lines
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1200; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 630);
    ctx.stroke();
  }
  for (let y = 0; y <= 630; y += 48) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1200, y);
    ctx.stroke();
  }

  // Outer frame
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, 1144, 574);

  // Brand header
  ctx.fillStyle = '#22D3EE';
  ctx.font = '700 32px Inter, system-ui, sans-serif';
  ctx.fillText('SPEEDLY', 64, 92);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 18px Inter, system-ui, sans-serif';
  ctx.fillText('Understand your connection', 216, 90);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 18px JetBrains Mono, monospace';
  ctx.fillText(formatDateTime(result.timestamp), 1136, 90);
  ctx.textAlign = 'left';

  // Metric cards
  const metrics = [
    {
      label: 'DOWNLOAD',
      value: formatSpeedWithUnit(result.download.finalMbps, unit),
      sub: `Peak ${formatSpeedWithUnit(result.download.maxMbps, unit)}`,
      accent: '#22D3EE',
      x: 64,
    },
    {
      label: 'UPLOAD',
      value: formatSpeedWithUnit(result.upload.finalMbps, unit),
      sub: `Peak ${formatSpeedWithUnit(result.upload.maxMbps, unit)}`,
      accent: '#A855F7',
      x: 424,
    },
    {
      label: 'PING / JITTER',
      value: formatMs(result.latency.idleMs),
      sub: `Jitter ${formatMs(result.latency.jitterAvgMs)} • Bloat ${result.bufferbloat.grade}`,
      accent: '#38BDF8',
      x: 784,
    },
  ];

  for (const m of metrics) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(m.x, 150, 352, 220);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(m.x, 150, 352, 220);

    ctx.fillStyle = m.accent;
    ctx.fillRect(m.x, 150, 352, 4);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 15px Inter, system-ui, sans-serif';
    ctx.fillText(m.label, m.x + 28, 198);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 40px JetBrains Mono, monospace';
    ctx.fillText(m.value, m.x + 28, 266);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 16px Inter, system-ui, sans-serif';
    ctx.fillText(m.sub, m.x + 28, 326);
  }

  // Score & server footer box
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(64, 412, 1072, 146);
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
  ctx.strokeRect(64, 412, 1072, 146);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 15px Inter, system-ui, sans-serif';
  ctx.fillText('SPEEDLY SCORE', 96, 456);

  ctx.fillStyle = '#22D3EE';
  ctx.font = '700 46px JetBrains Mono, monospace';
  ctx.fillText(result.score ? `${result.score.overall}/100` : 'N/A', 96, 518);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '600 22px Inter, system-ui, sans-serif';
  ctx.fillText(result.score ? result.score.rating : 'Insufficient Data', 290, 514);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 16px Inter, system-ui, sans-serif';
  ctx.fillText('TEST SERVER (NO IP EXPOSED)', 1104, 456);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 20px Inter, system-ui, sans-serif';
  ctx.fillText(`${result.server.name} — ${result.server.city}, ${result.server.country}`, 1104, 502);
  ctx.textAlign = 'left';

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG'));
    }, 'image/png');
  });
}
