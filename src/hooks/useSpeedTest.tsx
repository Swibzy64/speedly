import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import type { LiveTestState } from '../types/speedtest';
import { runRealSpeedTest } from '../services/speedTestEngine';
import { fetchIpInformation } from '../services/ipService';
import { useHistory } from './useHistory';
import { useServers } from './useServers';
import { useSettings } from './useSettings';

const INITIAL_STATE: LiveTestState = {
  phase: 'idle',
  progressPct: 0,
  statusMessage: 'Ready to measure your connection.',
  currentSpeedMbps: 0,
  downloadMbps: null,
  downloadAvgMbps: null,
  downloadMaxMbps: null,
  downloadMinMbps: null,
  uploadMbps: null,
  uploadAvgMbps: null,
  uploadMaxMbps: null,
  pingIdleMs: null,
  pingMinMs: null,
  pingAvgMs: null,
  pingMaxMs: null,
  pingDownloadLoadedMs: null,
  pingUploadLoadedMs: null,
  jitterAvgMs: null,
  jitterMaxMs: null,
  downloadSamples: [],
  uploadSamples: [],
  latencySamples: [],
  error: null,
  result: null,
};

interface SpeedTestContextValue {
  state: LiveTestState;
  isRunning: boolean;
  startTest: () => Promise<void>;
  cancelTest: () => void;
  resetTest: () => void;
}

const SpeedTestContext = createContext<SpeedTestContextValue | null>(null);

export const SpeedTestProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<LiveTestState>(INITIAL_STATE);
  const abortRef = useRef<AbortController | null>(null);
  const { selectedServer, healthMap } = useServers();
  const { settings } = useSettings();
  const { addResult } = useHistory();

  const isRunning =
    state.phase === 'initializing' ||
    state.phase === 'ping' ||
    state.phase === 'download' ||
    state.phase === 'upload' ||
    state.phase === 'finalizing';

  const cancelTest = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setState((prev) => ({
      ...prev,
      phase: 'cancelled',
      currentSpeedMbps: 0,
      statusMessage: 'Test cancelled by user.',
    }));
  }, []);

  const resetTest = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setState(INITIAL_STATE);
  }, []);

  const startTest = useCallback(async () => {
    if (abortRef.current) {
      abortRef.current.abort();
    }

    if (!selectedServer) {
      setState({
        ...INITIAL_STATE,
        phase: 'error',
        statusMessage: 'No speed-test server configured.',
        error:
          'No test server is configured or reachable. Add a Speedly Node or LibreSpeed-compatible server on the Servers page, or run the companion backend locally.',
      });
      return;
    }

    const health = healthMap[selectedServer.id];
    if (health && health.status === 'offline') {
      setState({
        ...INITIAL_STATE,
        phase: 'error',
        statusMessage: `Selected server "${selectedServer.name}" is offline.`,
        error: `Selected server "${selectedServer.name}" (${selectedServer.baseUrl}) failed its health check${health.error ? `: ${health.error}` : ''}. Switch servers or start the backend node.`,
      });
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    setState({
      ...INITIAL_STATE,
      phase: 'initializing',
      statusMessage: `Preparing measurement against ${selectedServer.name}...`,
    });

    // Fetch ISP name only if user allows storing ISP in history
    let ispName: string | null = null;
    if (settings.includeIspInHistory) {
      try {
        const ipData = await fetchIpInformation();
        ispName = ipData.isp;
      } catch {
        ispName = null;
      }
    }

    try {
      const result = await runRealSpeedTest({
        server: selectedServer,
        durationSeconds: settings.testDurationSeconds,
        parallelStreams: settings.parallelStreams,
        isp: ispName,
        signal: controller.signal,
        onUpdate: (patch) => {
          setState((prev) => ({ ...prev, ...patch }));
        },
      });

      if (settings.saveHistoryLocally) {
        await addResult(result);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setState((prev) => ({
          ...prev,
          phase: 'cancelled',
          currentSpeedMbps: 0,
          statusMessage: 'Test cancelled by user.',
        }));
      } else {
        const message = err instanceof Error ? err.message : 'Speed test failed unexpectedly.';
        setState((prev) => ({
          ...prev,
          phase: 'error',
          currentSpeedMbps: 0,
          statusMessage: 'Speed test failed.',
          error: message,
        }));
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  }, [selectedServer, healthMap, settings, addResult]);

  return (
    <SpeedTestContext.Provider value={{ state, isRunning, startTest, cancelTest, resetTest }}>
      {children}
    </SpeedTestContext.Provider>
  );
};

export function useSpeedTest(): SpeedTestContextValue {
  const ctx = useContext(SpeedTestContext);
  if (!ctx) throw new Error('useSpeedTest must be used within SpeedTestProvider');
  return ctx;
}
