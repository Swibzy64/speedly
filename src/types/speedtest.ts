export type TestPhase =
  | 'idle'
  | 'initializing'
  | 'ping'
  | 'download'
  | 'upload'
  | 'finalizing'
  | 'complete'
  | 'cancelled'
  | 'error';

export interface ThroughputSample {
  elapsedMs: number;
  mbps: number;
  loadedPingMs: number | null;
  bytes: number;
}

export interface LatencySample {
  seq: number;
  elapsedMs: number;
  rttMs: number;
  phase: 'idle' | 'download' | 'upload';
  ok: boolean;
}

export interface ThroughputMetrics {
  finalMbps: number;
  avgMbps: number;
  maxMbps: number;
  minMbps: number;
  totalBytes: number;
  samples: ThroughputSample[];
}

export interface LatencyMetrics {
  idleMs: number;
  minMs: number;
  avgMs: number;
  maxMs: number;
  downloadLoadedMs: number | null;
  uploadLoadedMs: number | null;
  jitterAvgMs: number;
  jitterMaxMs: number;
  samples: LatencySample[];
}

export interface PacketProbeMetrics {
  sent: number;
  succeeded: number;
  failed: number;
  lossPct: number | null;
  methodologyNote: string;
}

export type BufferbloatGrade = 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' | 'Insufficient Data';

export interface BufferbloatAssessment {
  grade: BufferbloatGrade;
  idleMs: number;
  downloadDeltaMs: number | null;
  uploadDeltaMs: number | null;
  worstDeltaMs: number | null;
  explanation: string;
}

export interface StabilityMetrics {
  score: number;
  throughputCovPct: number | null;
  latencyStdDevMs: number;
  interruptionCount: number;
}

export interface SpeedlyScoreBreakdown {
  overall: number;
  rating: 'Exceptional' | 'Strong' | 'Solid' | 'Fair' | 'Constrained';
  download: number;
  upload: number;
  latency: number;
  stability: number;
  methodology: {
    weights: string;
    downloadFormula: string;
    uploadFormula: string;
    latencyFormula: string;
    stabilityFormula: string;
  };
}

export interface SpeedTestServerSummary {
  id: string;
  name: string;
  country: string;
  city: string;
  baseUrl: string;
}

export interface SpeedTestResult {
  id: string;
  timestamp: string;
  durationSeconds: number;
  download: ThroughputMetrics;
  upload: ThroughputMetrics;
  latency: LatencyMetrics;
  packetProbe: PacketProbeMetrics;
  bufferbloat: BufferbloatAssessment;
  stability: StabilityMetrics;
  score: SpeedlyScoreBreakdown | null;
  server: SpeedTestServerSummary;
  isp: string | null;
  connectionStatus: 'online' | 'offline';
}

export interface LiveTestState {
  phase: TestPhase;
  progressPct: number;
  statusMessage: string;
  currentSpeedMbps: number;
  downloadMbps: number | null;
  downloadAvgMbps: number | null;
  downloadMaxMbps: number | null;
  downloadMinMbps: number | null;
  uploadMbps: number | null;
  uploadAvgMbps: number | null;
  uploadMaxMbps: number | null;
  pingIdleMs: number | null;
  pingMinMs: number | null;
  pingAvgMs: number | null;
  pingMaxMs: number | null;
  pingDownloadLoadedMs: number | null;
  pingUploadLoadedMs: number | null;
  jitterAvgMs: number | null;
  jitterMaxMs: number | null;
  downloadSamples: ThroughputSample[];
  uploadSamples: ThroughputSample[];
  latencySamples: LatencySample[];
  error: string | null;
  result: SpeedTestResult | null;
}
