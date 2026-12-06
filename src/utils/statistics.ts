export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

export function minVal(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => (v < acc ? v : acc), values[0]);
}

export function maxVal(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => (v > acc ? v : acc), values[0]);
}

export function stdDev(values: number[]): number {
  if (values.length < 2) return 0;
  const avg = mean(values);
  const variance = values.reduce((acc, v) => acc + (v - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

export function coefficientOfVariationPct(values: number[]): number | null {
  if (values.length < 3) return null;
  const avg = mean(values);
  if (avg <= 0) return null;
  return (stdDev(values) / avg) * 100;
}

/**
 * Computes consecutive RTT variation (|RTT_i - RTT_{i-1}|) as an application-layer
 * approximation of RFC 3550 interarrival jitter.
 */
export function computeJitter(rtts: number[]): { avgMs: number; maxMs: number } {
  if (rtts.length < 2) return { avgMs: 0, maxMs: 0 };
  const diffs: number[] = [];
  for (let i = 1; i < rtts.length; i += 1) {
    diffs.push(Math.abs(rtts[i] - rtts[i - 1]));
  }
  return {
    avgMs: mean(diffs),
    maxMs: maxVal(diffs),
  };
}

/**
 * Computes a trimmed mean after discarding warmup / outlier extremes to reflect sustained throughput.
 */
export function sustainedThroughput(values: number[]): number {
  if (values.length === 0) return 0;
  if (values.length < 5) return mean(values);
  // Drop initial 20% ramp-up samples, then take upper-middle 70% trimmed mean
  const afterWarmup = values.slice(Math.floor(values.length * 0.2));
  const sorted = [...afterWarmup].sort((a, b) => a - b);
  const trimLow = Math.floor(sorted.length * 0.15);
  const trimHigh = Math.ceil(sorted.length * 0.95);
  const slice = sorted.slice(trimLow, Math.max(trimLow + 1, trimHigh));
  return mean(slice);
}
