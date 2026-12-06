import type { SpeedUnit } from '../types/settings';
import type { SpeedTestResult } from '../types/speedtest';

export function convertSpeed(mbps: number, unit: SpeedUnit): number {
  if (!Number.isFinite(mbps) || mbps < 0) return 0;
  switch (unit) {
    case 'Gbps':
      return mbps / 1000;
    case 'MB/s':
      return mbps / 8;
    case 'Mbps':
    default:
      return mbps;
  }
}

export function formatSpeedValue(mbps: number | null | undefined, unit: SpeedUnit): string {
  if (mbps === null || mbps === undefined || !Number.isFinite(mbps)) return '—';
  const val = convertSpeed(mbps, unit);
  if (unit === 'Gbps') return val.toFixed(val >= 10 ? 2 : 3);
  if (val >= 100) return val.toFixed(1);
  if (val >= 10) return val.toFixed(1);
  return val.toFixed(2);
}

export function formatSpeedWithUnit(mbps: number | null | undefined, unit: SpeedUnit): string {
  if (mbps === null || mbps === undefined || !Number.isFinite(mbps)) return '—';
  return `${formatSpeedValue(mbps, unit)} ${unit}`;
}

export function formatMs(ms: number | null | undefined, decimals = 1): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return '—';
  return `${ms.toFixed(decimals)} ms`;
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let idx = 0;
  let value = bytes;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export function resultsToCsv(results: SpeedTestResult[]): string {
  const headers = [
    'id',
    'timestamp',
    'download_mbps',
    'download_avg_mbps',
    'download_max_mbps',
    'upload_mbps',
    'upload_avg_mbps',
    'upload_max_mbps',
    'ping_idle_ms',
    'ping_avg_ms',
    'ping_min_ms',
    'ping_max_ms',
    'ping_dl_loaded_ms',
    'ping_ul_loaded_ms',
    'jitter_avg_ms',
    'jitter_max_ms',
    'packet_loss_pct',
    'bufferbloat_grade',
    'stability_score',
    'speedly_score',
    'server_name',
    'server_location',
    'isp',
    'duration_s',
  ];

  const escape = (val: string | number | null | undefined): string => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = results.map((r) => [
    r.id,
    r.timestamp,
    r.download.finalMbps.toFixed(2),
    r.download.avgMbps.toFixed(2),
    r.download.maxMbps.toFixed(2),
    r.upload.finalMbps.toFixed(2),
    r.upload.avgMbps.toFixed(2),
    r.upload.maxMbps.toFixed(2),
    r.latency.idleMs.toFixed(2),
    r.latency.avgMs.toFixed(2),
    r.latency.minMs.toFixed(2),
    r.latency.maxMs.toFixed(2),
    r.latency.downloadLoadedMs !== null ? r.latency.downloadLoadedMs.toFixed(2) : '',
    r.latency.uploadLoadedMs !== null ? r.latency.uploadLoadedMs.toFixed(2) : '',
    r.latency.jitterAvgMs.toFixed(2),
    r.latency.jitterMaxMs.toFixed(2),
    r.packetProbe.lossPct !== null ? r.packetProbe.lossPct.toFixed(2) : '',
    r.bufferbloat.grade,
    r.stability.score.toFixed(0),
    r.score ? r.score.overall : '',
    r.server.name,
    `${r.server.city}, ${r.server.country}`,
    r.isp || '',
    r.durationSeconds.toFixed(1),
  ].map(escape).join(','));

  return [headers.join(','), ...rows].join('\n');
}
