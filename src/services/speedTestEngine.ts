import type { SpeedTestServer } from '../types/server';
import type {
  LatencySample,
  LiveTestState,
  SpeedTestResult,
  ThroughputSample,
} from '../types/speedtest';
import { assessBufferbloat, computeSpeedlyScore, computeStabilityMetrics } from '../utils/scoring';
import {
  coefficientOfVariationPct,
  computeJitter,
  maxVal,
  mean,
  minVal,
  stdDev,
  sustainedThroughput,
} from '../utils/statistics';

export interface RunSpeedTestOptions {
  server: SpeedTestServer;
  durationSeconds: number;
  parallelStreams: number;
  isp: string | null;
  onUpdate: (patch: Partial<LiveTestState>) => void;
  signal: AbortSignal;
}

function throwIfAborted(signal: AbortSignal): void {
  if (signal.aborted) {
    throw new DOMException('Speed test cancelled by user', 'AbortError');
  }
}

function buildRandomUploadPayload(sizeBytes: number): Blob {
  const buffer = new Uint8Array(sizeBytes);
  // crypto.getRandomValues enforces a 65,536-byte limit per call
  const step = 65536;
  for (let offset = 0; offset < sizeBytes; offset += step) {
    const slice = buffer.subarray(offset, Math.min(offset + step, sizeBytes));
    crypto.getRandomValues(slice);
  }
  return new Blob([buffer], { type: 'application/octet-stream' });
}

async function singlePingProbe(
  url: string,
  signal: AbortSignal,
  timeoutMs = 3000,
): Promise<{ ok: boolean; rttMs: number }> {
  const controller = new AbortController();
  const onParentAbort = () => controller.abort();
  signal.addEventListener('abort', onParentAbort, { once: true });
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const sep = url.includes('?') ? '&' : '?';
  const start = performance.now();

  try {
    const res = await fetch(`${url}${sep}r=${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    const rttMs = performance.now() - start;
    return { ok: res.ok, rttMs };
  } catch {
    if (signal.aborted) {
      throw new DOMException('Speed test cancelled by user', 'AbortError');
    }
    return { ok: false, rttMs: performance.now() - start };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', onParentAbort);
  }
}

export async function runRealSpeedTest(options: RunSpeedTestOptions): Promise<SpeedTestResult> {
  const { server, durationSeconds, parallelStreams, isp, onUpdate, signal } = options;

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error('No active internet connection detected (navigator.onLine is false).');
  }

  const startedAt = performance.now();
  const pingUrl = `${server.baseUrl}${server.pingPath}`;
  const dlUrl = `${server.baseUrl}${server.dlPath}`;
  const ulUrl = `${server.baseUrl}${server.ulPath}`;

  onUpdate({
    phase: 'initializing',
    progressPct: 3,
    statusMessage: `Connecting to ${server.name} (${server.city})...`,
    error: null,
  });

  // 1. Warm-up handshake & reachability verification
  const warmup = await singlePingProbe(pingUrl, signal, 4000);
  if (!warmup.ok) {
    throw new Error(
      `Test server "${server.name}" (${server.baseUrl}) is unreachable or returned an error. Select another node or verify the backend is running.`,
    );
  }

  // 2. Idle Ping & Jitter phase (10 genuine RTT samples)
  onUpdate({
    phase: 'ping',
    progressPct: 8,
    statusMessage: 'Measuring idle latency and jitter...',
  });

  const latencySamples: LatencySample[] = [];
  const idleRtts: number[] = [];
  let totalProbesSent = 0;
  let totalProbesSucceeded = 0;
  let totalProbesFailed = 0;
  let seq = 0;

  for (let i = 0; i < 10; i += 1) {
    throwIfAborted(signal);
    const probe = await singlePingProbe(pingUrl, signal, 3000);
    totalProbesSent += 1;
    seq += 1;
    if (probe.ok) {
      totalProbesSucceeded += 1;
      idleRtts.push(probe.rttMs);
    } else {
      totalProbesFailed += 1;
    }

    latencySamples.push({
      seq,
      elapsedMs: Math.round(performance.now() - startedAt),
      rttMs: Number(probe.rttMs.toFixed(2)),
      phase: 'idle',
      ok: probe.ok,
    });

    const jitterNow = computeJitter(idleRtts);
    onUpdate({
      progressPct: 8 + Math.round(((i + 1) / 10) * 12),
      pingIdleMs: idleRtts.length ? mean(idleRtts) : null,
      pingMinMs: idleRtts.length ? minVal(idleRtts) : null,
      pingAvgMs: idleRtts.length ? mean(idleRtts) : null,
      pingMaxMs: idleRtts.length ? maxVal(idleRtts) : null,
      jitterAvgMs: idleRtts.length >= 2 ? jitterNow.avgMs : null,
      jitterMaxMs: idleRtts.length >= 2 ? jitterNow.maxMs : null,
      latencySamples: [...latencySamples],
    });
  }

  if (idleRtts.length < 3) {
    throw new Error('Too many latency probes failed during idle measurement. Connection may be unstable or blocked.');
  }

  const idlePingAvg = mean(idleRtts);

  // 3. Multi-stream Download + Concurrent Loaded Latency
  const dlPhaseDurationMs = durationSeconds * 1000;
  onUpdate({
    phase: 'download',
    progressPct: 22,
    statusMessage: `Testing download throughput (${parallelStreams} parallel streams)...`,
  });

  const downloadSamples: ThroughputSample[] = [];
  const dlLoadedRtts: number[] = [];
  let dlTotalBytes = 0;
  let dlWindowBytes = 0;
  const dlStart = performance.now();
  let dlLastTick = dlStart;
  let dlActive = true;

  const dlStreamControllers: AbortController[] = [];
  const abortAllDl = () => {
    dlActive = false;
    for (const c of dlStreamControllers) c.abort();
  };
  signal.addEventListener('abort', abortAllDl, { once: true });

  const runDownloadWorker = async (workerIndex: number): Promise<void> => {
    while (dlActive && !signal.aborted && performance.now() - dlStart < dlPhaseDurationMs) {
      const ctrl = new AbortController();
      dlStreamControllers.push(ctrl);
      const sep = dlUrl.includes('?') ? '&' : '?';
      try {
        const res = await fetch(
          `${dlUrl}${sep}ckSize=25&w=${workerIndex}&r=${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          { cache: 'no-store', signal: ctrl.signal },
        );
        if (!res.ok || !res.body) break;
        const reader = res.body.getReader();
        while (dlActive && !signal.aborted) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            dlTotalBytes += value.byteLength;
            dlWindowBytes += value.byteLength;
          }
          if (performance.now() - dlStart >= dlPhaseDurationMs) {
            ctrl.abort();
            break;
          }
        }
      } catch {
        // Expected on phase completion or cancellation
        if (signal.aborted) break;
      }
    }
  };

  // Concurrent loaded-latency sampler during download
  const dlPingLoop = (async () => {
    while (dlActive && !signal.aborted) {
      await new Promise((r) => setTimeout(r, 650));
      if (!dlActive || signal.aborted) break;
      try {
        const probe = await singlePingProbe(pingUrl, signal, 3000);
        totalProbesSent += 1;
        seq += 1;
        if (probe.ok) {
          totalProbesSucceeded += 1;
          dlLoadedRtts.push(probe.rttMs);
        } else {
          totalProbesFailed += 1;
        }
        latencySamples.push({
          seq,
          elapsedMs: Math.round(performance.now() - startedAt),
          rttMs: Number(probe.rttMs.toFixed(2)),
          phase: 'download',
          ok: probe.ok,
        });
      } catch {
        break;
      }
    }
  })();

  const dlTicker = setInterval(() => {
    const now = performance.now();
    const dtSec = (now - dlLastTick) / 1000;
    const elapsedMs = now - dlStart;
    if (dtSec >= 0.15) {
      const instantMbps = (dlWindowBytes * 8) / dtSec / 1_000_000;
      dlWindowBytes = 0;
      dlLastTick = now;

      const latestLoaded = dlLoadedRtts.length > 0 ? dlLoadedRtts[dlLoadedRtts.length - 1] : null;
      downloadSamples.push({
        elapsedMs: Math.round(elapsedMs),
        mbps: Number(instantMbps.toFixed(2)),
        loadedPingMs: latestLoaded !== null ? Number(latestLoaded.toFixed(2)) : null,
        bytes: dlTotalBytes,
      });

      const speedValues = downloadSamples.map((s) => s.mbps);
      const allSuccessRtts = [...idleRtts, ...dlLoadedRtts];
      const jitterNow = computeJitter(allSuccessRtts);
      const pct = Math.min(58, 22 + Math.round((elapsedMs / dlPhaseDurationMs) * 36));

      onUpdate({
        progressPct: pct,
        currentSpeedMbps: instantMbps,
        downloadMbps: sustainedThroughput(speedValues),
        downloadAvgMbps: mean(speedValues),
        downloadMaxMbps: maxVal(speedValues),
        downloadMinMbps: minVal(speedValues),
        pingDownloadLoadedMs: dlLoadedRtts.length > 0 ? mean(dlLoadedRtts) : null,
        pingAvgMs: mean(allSuccessRtts),
        pingMinMs: minVal(allSuccessRtts),
        pingMaxMs: maxVal(allSuccessRtts),
        jitterAvgMs: jitterNow.avgMs,
        jitterMaxMs: jitterNow.maxMs,
        downloadSamples: [...downloadSamples],
        latencySamples: [...latencySamples],
      });
    }
  }, 200);

  const workers = Array.from({ length: parallelStreams }, (_, idx) => runDownloadWorker(idx));
  await new Promise((resolve) => setTimeout(resolve, dlPhaseDurationMs));
  abortAllDl();
  clearInterval(dlTicker);
  await Promise.allSettled([...workers, dlPingLoop]);
  signal.removeEventListener('abort', abortAllDl);
  throwIfAborted(signal);

  if (dlTotalBytes === 0 || downloadSamples.length === 0) {
    throw new Error('Download test received 0 bytes from server. Check CORS headers or server availability.');
  }

  const dlSpeedValues = downloadSamples.map((s) => s.mbps);
  const dlFinalMbps = sustainedThroughput(dlSpeedValues);

  // 4. Multi-stream Upload + Concurrent Loaded Latency
  const ulPhaseDurationMs = durationSeconds * 1000;
  onUpdate({
    phase: 'upload',
    progressPct: 60,
    currentSpeedMbps: 0,
    statusMessage: `Testing upload throughput (${parallelStreams} parallel streams)...`,
  });

  const uploadBlob = buildRandomUploadPayload(2 * 1024 * 1024);
  const uploadSamples: ThroughputSample[] = [];
  const ulLoadedRtts: number[] = [];
  let ulCompletedBytes = 0;
  const ulInFlightBytes = new Map<number, number>();
  let ulPrevTotalBytes = 0;
  const ulStart = performance.now();
  let ulLastTick = ulStart;
  let ulActive = true;
  const activeXhrs = new Set<XMLHttpRequest>();

  const abortAllUl = () => {
    ulActive = false;
    for (const xhr of activeXhrs) {
      try {
        xhr.abort();
      } catch {
        // ignore
      }
    }
    activeXhrs.clear();
  };
  signal.addEventListener('abort', abortAllUl, { once: true });

  const runUploadWorker = async (workerIndex: number): Promise<void> => {
    let chunkId = 0;
    while (ulActive && !signal.aborted && performance.now() - ulStart < ulPhaseDurationMs) {
      const reqId = workerIndex * 10000 + chunkId++;
      await new Promise<void>((resolve) => {
        const xhr = new XMLHttpRequest();
        activeXhrs.add(xhr);
        const sep = ulUrl.includes('?') ? '&' : '?';
        xhr.open('POST', `${ulUrl}${sep}w=${workerIndex}&r=${Date.now()}_${reqId}`, true);
        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable || evt.loaded > 0) {
            ulInFlightBytes.set(reqId, evt.loaded);
          }
          if (performance.now() - ulStart >= ulPhaseDurationMs) {
            xhr.abort();
          }
        };
        xhr.onload = () => {
          const uploaded = ulInFlightBytes.get(reqId) ?? uploadBlob.size;
          ulInFlightBytes.delete(reqId);
          ulCompletedBytes += uploaded;
          activeXhrs.delete(xhr);
          resolve();
        };
        xhr.onerror = () => {
          ulInFlightBytes.delete(reqId);
          activeXhrs.delete(xhr);
          resolve();
        };
        xhr.onabort = () => {
          const partial = ulInFlightBytes.get(reqId) ?? 0;
          ulInFlightBytes.delete(reqId);
          ulCompletedBytes += partial;
          activeXhrs.delete(xhr);
          resolve();
        };
        xhr.send(uploadBlob);
      });
    }
  };

  const ulPingLoop = (async () => {
    while (ulActive && !signal.aborted) {
      await new Promise((r) => setTimeout(r, 650));
      if (!ulActive || signal.aborted) break;
      try {
        const probe = await singlePingProbe(pingUrl, signal, 3000);
        totalProbesSent += 1;
        seq += 1;
        if (probe.ok) {
          totalProbesSucceeded += 1;
          ulLoadedRtts.push(probe.rttMs);
        } else {
          totalProbesFailed += 1;
        }
        latencySamples.push({
          seq,
          elapsedMs: Math.round(performance.now() - startedAt),
          rttMs: Number(probe.rttMs.toFixed(2)),
          phase: 'upload',
          ok: probe.ok,
        });
      } catch {
        break;
      }
    }
  })();

  const ulTicker = setInterval(() => {
    const now = performance.now();
    const dtSec = (now - ulLastTick) / 1000;
    const elapsedMs = now - ulStart;
    if (dtSec >= 0.15) {
      let inFlightSum = 0;
      for (const bytes of ulInFlightBytes.values()) inFlightSum += bytes;
      const currentTotal = ulCompletedBytes + inFlightSum;
      const deltaBytes = Math.max(0, currentTotal - ulPrevTotalBytes);
      ulPrevTotalBytes = currentTotal;
      ulLastTick = now;

      const instantMbps = (deltaBytes * 8) / dtSec / 1_000_000;
      const latestLoaded = ulLoadedRtts.length > 0 ? ulLoadedRtts[ulLoadedRtts.length - 1] : null;
      uploadSamples.push({
        elapsedMs: Math.round(elapsedMs),
        mbps: Number(instantMbps.toFixed(2)),
        loadedPingMs: latestLoaded !== null ? Number(latestLoaded.toFixed(2)) : null,
        bytes: currentTotal,
      });

      const speedValues = uploadSamples.map((s) => s.mbps);
      const allSuccessRtts = [...idleRtts, ...dlLoadedRtts, ...ulLoadedRtts];
      const jitterNow = computeJitter(allSuccessRtts);
      const pct = Math.min(96, 60 + Math.round((elapsedMs / ulPhaseDurationMs) * 36));

      onUpdate({
        progressPct: pct,
        currentSpeedMbps: instantMbps,
        uploadMbps: sustainedThroughput(speedValues),
        uploadAvgMbps: mean(speedValues),
        uploadMaxMbps: maxVal(speedValues),
        pingUploadLoadedMs: ulLoadedRtts.length > 0 ? mean(ulLoadedRtts) : null,
        pingAvgMs: mean(allSuccessRtts),
        pingMinMs: minVal(allSuccessRtts),
        pingMaxMs: maxVal(allSuccessRtts),
        jitterAvgMs: jitterNow.avgMs,
        jitterMaxMs: jitterNow.maxMs,
        uploadSamples: [...uploadSamples],
        latencySamples: [...latencySamples],
      });
    }
  }, 200);

  const ulWorkers = Array.from({ length: parallelStreams }, (_, idx) => runUploadWorker(idx));
  await new Promise((resolve) => setTimeout(resolve, ulPhaseDurationMs));
  abortAllUl();
  clearInterval(ulTicker);
  await Promise.allSettled([...ulWorkers, ulPingLoop]);
  signal.removeEventListener('abort', abortAllUl);
  throwIfAborted(signal);

  const ulFinalBytes = ulPrevTotalBytes || ulCompletedBytes;
  if (ulFinalBytes === 0 || uploadSamples.length === 0) {
    throw new Error('Upload test transferred 0 bytes. Check server upload limits or CORS configuration.');
  }

  onUpdate({
    phase: 'finalizing',
    progressPct: 98,
    statusMessage: 'Analyzing stability, bufferbloat, and Speedly Score...',
  });

  const ulSpeedValues = uploadSamples.map((s) => s.mbps);
  const ulFinalMbps = sustainedThroughput(ulSpeedValues);
  const allRtts = [...idleRtts, ...dlLoadedRtts, ...ulLoadedRtts];
  const jitterFinal = computeJitter(allRtts);
  const dlLoadedAvg = dlLoadedRtts.length > 0 ? mean(dlLoadedRtts) : null;
  const ulLoadedAvg = ulLoadedRtts.length > 0 ? mean(ulLoadedRtts) : null;

  const bufferbloat = assessBufferbloat(idlePingAvg, dlLoadedAvg, ulLoadedAvg);
  const dlCov = coefficientOfVariationPct(dlSpeedValues.slice(Math.floor(dlSpeedValues.length * 0.2)));
  const stability = computeStabilityMetrics({
    throughputCovPct: dlCov,
    latencyStdDevMs: stdDev(allRtts),
    jitterAvgMs: jitterFinal.avgMs,
    interruptionCount: totalProbesFailed,
  });

  const score = computeSpeedlyScore({
    downloadMbps: dlFinalMbps,
    uploadMbps: ulFinalMbps,
    idlePingMs: idlePingAvg,
    loadedDeltaMs: bufferbloat.worstDeltaMs,
    stabilityScore: stability.score,
    latencySampleCount: allRtts.length,
    downloadSampleCount: downloadSamples.length,
    uploadSampleCount: uploadSamples.length,
  });

  const lossPct = totalProbesSent > 0 ? Number(((totalProbesFailed / totalProbesSent) * 100).toFixed(2)) : null;

  const result: SpeedTestResult = {
    id: `spd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    durationSeconds: Number(((performance.now() - startedAt) / 1000).toFixed(1)),
    download: {
      finalMbps: Number(dlFinalMbps.toFixed(2)),
      avgMbps: Number(mean(dlSpeedValues).toFixed(2)),
      maxMbps: Number(maxVal(dlSpeedValues).toFixed(2)),
      minMbps: Number(minVal(dlSpeedValues).toFixed(2)),
      totalBytes: dlTotalBytes,
      samples: downloadSamples,
    },
    upload: {
      finalMbps: Number(ulFinalMbps.toFixed(2)),
      avgMbps: Number(mean(ulSpeedValues).toFixed(2)),
      maxMbps: Number(maxVal(ulSpeedValues).toFixed(2)),
      minMbps: Number(minVal(ulSpeedValues).toFixed(2)),
      totalBytes: ulFinalBytes,
      samples: uploadSamples,
    },
    latency: {
      idleMs: Number(idlePingAvg.toFixed(2)),
      minMs: Number(minVal(allRtts).toFixed(2)),
      avgMs: Number(mean(allRtts).toFixed(2)),
      maxMs: Number(maxVal(allRtts).toFixed(2)),
      downloadLoadedMs: dlLoadedAvg !== null ? Number(dlLoadedAvg.toFixed(2)) : null,
      uploadLoadedMs: ulLoadedAvg !== null ? Number(ulLoadedAvg.toFixed(2)) : null,
      jitterAvgMs: Number(jitterFinal.avgMs.toFixed(2)),
      jitterMaxMs: Number(jitterFinal.maxMs.toFixed(2)),
      samples: latencySamples,
    },
    packetProbe: {
      sent: totalProbesSent,
      succeeded: totalProbesSucceeded,
      failed: totalProbesFailed,
      lossPct,
      methodologyNote:
        'Measured via HTTP probe failure rate across idle and loaded RTT checks. Standard web browsers do not have raw ICMP or UDP socket access, so this reflects HTTP-layer request reliability rather than true IP packet loss.',
    },
    bufferbloat,
    stability,
    score,
    server: {
      id: server.id,
      name: server.name,
      country: server.country,
      city: server.city,
      baseUrl: server.baseUrl,
    },
    isp,
    connectionStatus: typeof navigator !== 'undefined' && navigator.onLine ? 'online' : 'offline',
  };

  onUpdate({
    phase: 'complete',
    progressPct: 100,
    currentSpeedMbps: result.download.finalMbps,
    statusMessage: 'Diagnostic speed test complete.',
    result,
  });

  return result;
}
