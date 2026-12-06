import type {
  BufferbloatAssessment,
  BufferbloatGrade,
  SpeedlyScoreBreakdown,
  StabilityMetrics,
} from '../types/speedtest';

function clamp(min: number, max: number, value: number): number {
  return Math.min(max, Math.max(min, value));
}

export function assessBufferbloat(
  idleMs: number,
  downloadLoadedMs: number | null,
  uploadLoadedMs: number | null,
): BufferbloatAssessment {
  if (!Number.isFinite(idleMs) || idleMs <= 0 || (downloadLoadedMs === null && uploadLoadedMs === null)) {
    return {
      grade: 'Insufficient Data',
      idleMs: idleMs || 0,
      downloadDeltaMs: null,
      uploadDeltaMs: null,
      worstDeltaMs: null,
      explanation:
        'Loaded-latency measurements could not be collected during transfer, so latency-under-load cannot be graded.',
    };
  }

  const downloadDeltaMs = downloadLoadedMs !== null ? Math.max(0, downloadLoadedMs - idleMs) : null;
  const uploadDeltaMs = uploadLoadedMs !== null ? Math.max(0, uploadLoadedMs - idleMs) : null;
  const deltas = [downloadDeltaMs, uploadDeltaMs].filter((d): d is number => d !== null);
  const worstDeltaMs = deltas.length > 0 ? Math.max(...deltas) : null;

  if (worstDeltaMs === null) {
    return {
      grade: 'Insufficient Data',
      idleMs,
      downloadDeltaMs,
      uploadDeltaMs,
      worstDeltaMs,
      explanation: 'Insufficient loaded-latency probe samples to classify bufferbloat.',
    };
  }

  let grade: BufferbloatGrade;
  let explanation: string;

  if (worstDeltaMs < 5) {
    grade = 'A+';
    explanation =
      'Latency increased by less than 5 ms under load. End-to-end queuing delay stayed minimal during saturation.';
  } else if (worstDeltaMs < 20) {
    grade = 'A';
    explanation =
      'Latency increased by 5–20 ms under load. Interactive calls and gaming remain responsive during active transfers.';
  } else if (worstDeltaMs < 50) {
    grade = 'B';
    explanation =
      'Moderate latency inflation (20–50 ms) observed under load. Slight jitter may occur during simultaneous heavy uploads or downloads.';
  } else if (worstDeltaMs < 120) {
    grade = 'C';
    explanation =
      'Noticeable latency inflation (50–120 ms) under load, suggesting queue buildup along the path (modem, router, or ISP link).';
  } else if (worstDeltaMs < 250) {
    grade = 'D';
    explanation =
      'High latency inflation (120–250 ms) under load. Real-time audio/video may stutter when saturating your connection.';
  } else {
    grade = 'F';
    explanation =
      'Severe latency inflation (250+ ms) under load. Note: browser tests measure end-to-end HTTP RTT rather than inspecting router hardware queues directly.';
  }

  return {
    grade,
    idleMs,
    downloadDeltaMs,
    uploadDeltaMs,
    worstDeltaMs,
    explanation,
  };
}

export function computeStabilityMetrics(params: {
  throughputCovPct: number | null;
  latencyStdDevMs: number;
  jitterAvgMs: number;
  interruptionCount: number;
}): StabilityMetrics {
  const covPenalty = params.throughputCovPct !== null ? Math.min(35, Math.max(0, params.throughputCovPct - 8) * 0.7) : 0;
  const jitterPenalty = Math.min(35, params.jitterAvgMs * 1.4);
  const stdDevPenalty = Math.min(20, params.latencyStdDevMs * 0.6);
  const interruptionPenalty = params.interruptionCount * 12;

  const score = Math.round(clamp(0, 100, 100 - covPenalty - jitterPenalty - stdDevPenalty - interruptionPenalty));

  return {
    score,
    throughputCovPct: params.throughputCovPct,
    latencyStdDevMs: params.latencyStdDevMs,
    interruptionCount: params.interruptionCount,
  };
}

export function computeSpeedlyScore(params: {
  downloadMbps: number;
  uploadMbps: number;
  idlePingMs: number;
  loadedDeltaMs: number | null;
  stabilityScore: number;
  latencySampleCount: number;
  downloadSampleCount: number;
  uploadSampleCount: number;
}): SpeedlyScoreBreakdown | null {
  // Never assign a score when insufficient measurements exist
  if (
    params.downloadSampleCount < 3 ||
    params.uploadSampleCount < 3 ||
    params.latencySampleCount < 3 ||
    !Number.isFinite(params.downloadMbps) ||
    !Number.isFinite(params.uploadMbps) ||
    !Number.isFinite(params.idlePingMs) ||
    params.downloadMbps <= 0 ||
    params.uploadMbps <= 0
  ) {
    return null;
  }

  const download = Math.round(clamp(0, 100, 33.3 * Math.log10(1 + params.downloadMbps)));
  const upload = Math.round(clamp(0, 100, 36.0 * Math.log10(1 + params.uploadMbps)));
  const idleBase = 105 - 0.55 * params.idlePingMs;
  const bloatPenalty =
    params.loadedDeltaMs !== null ? Math.min(25, Math.max(0, (params.loadedDeltaMs - 15) * 0.25)) : 0;
  const latency = Math.round(clamp(0, 100, idleBase - bloatPenalty));
  const stability = Math.round(clamp(0, 100, params.stabilityScore));

  const overall = Math.round(0.3 * download + 0.2 * upload + 0.25 * latency + 0.25 * stability);

  let rating: SpeedlyScoreBreakdown['rating'];
  if (overall >= 90) rating = 'Exceptional';
  else if (overall >= 75) rating = 'Strong';
  else if (overall >= 58) rating = 'Solid';
  else if (overall >= 40) rating = 'Fair';
  else rating = 'Constrained';

  return {
    overall,
    rating,
    download,
    upload,
    latency,
    stability,
    methodology: {
      weights: '30% Download + 20% Upload + 25% Latency + 25% Stability',
      downloadFormula: 'clamp(0, 100, 33.3 * log10(1 + downloadMbps)) — 100 Mbps ≈ 67, 500 Mbps ≈ 90, 1000 Mbps = 100',
      uploadFormula: 'clamp(0, 100, 36.0 * log10(1 + uploadMbps)) — 25 Mbps ≈ 51, 100 Mbps ≈ 72, 600+ Mbps = 100',
      latencyFormula: 'clamp(0, 100, (105 - 0.55 * idlePingMs) - min(25, max(0, (loadedDeltaMs - 15) * 0.25)))',
      stabilityFormula: '100 minus penalties for jitter, RTT std deviation, throughput variation (COV%), and failed probes',
    },
  };
}
