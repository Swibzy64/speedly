import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ServerHealth, SpeedTestServer } from '../types/server';
import {
  addCustomServer,
  checkServerHealth,
  getAllServers,
  pickFastestOnlineServer,
  removeCustomServer,
} from '../services/serverService';
import { useSettings } from './useSettings';

interface ServersContextValue {
  servers: SpeedTestServer[];
  healthMap: Record<string, ServerHealth>;
  checkingHealth: boolean;
  selectedServer: SpeedTestServer | null;
  selectServer: (serverId: string) => void;
  refreshHealth: () => Promise<void>;
  addServer: (input: {
    name: string;
    country: string;
    city: string;
    baseUrl: string;
    mode?: 'speedly' | 'librespeed-php';
  }) => Promise<SpeedTestServer>;
  deleteServer: (serverId: string) => void;
}

const ServersContext = createContext<ServersContextValue | null>(null);

export const ServersProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings, updateSettings } = useSettings();
  const [servers, setServers] = useState<SpeedTestServer[]>(() => getAllServers());
  const [healthMap, setHealthMap] = useState<Record<string, ServerHealth>>({});
  const [checkingHealth, setCheckingHealth] = useState(false);

  const runHealthChecks = useCallback(async (targetServers: SpeedTestServer[]) => {
    if (targetServers.length === 0) return;
    setCheckingHealth(true);
    try {
      const checks = await Promise.all(targetServers.map((s) => checkServerHealth(s)));
      const next: Record<string, ServerHealth> = {};
      for (const c of checks) {
        next[c.serverId] = c;
      }
      setHealthMap((prev) => ({ ...prev, ...next }));
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    void runHealthChecks(servers);
    // Run on mount only; manual refresh updates thereafter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshHealth = useCallback(async () => {
    const latest = getAllServers();
    setServers(latest);
    await runHealthChecks(latest);
  }, [runHealthChecks]);

  const selectedServer = useMemo(() => {
    if (servers.length === 0) return null;
    if (!settings.autoSelectServer && settings.preferredServerId) {
      const explicit = servers.find((s) => s.id === settings.preferredServerId);
      if (explicit) return explicit;
    }
    const fastest = pickFastestOnlineServer(servers, healthMap);
    if (fastest) return fastest;
    if (settings.preferredServerId) {
      const fallbackPreferred = servers.find((s) => s.id === settings.preferredServerId);
      if (fallbackPreferred) return fallbackPreferred;
    }
    return servers[0];
  }, [servers, settings.autoSelectServer, settings.preferredServerId, healthMap]);

  const selectServer = useCallback(
    (serverId: string) => {
      updateSettings({ autoSelectServer: false, preferredServerId: serverId });
    },
    [updateSettings],
  );

  const addServer = useCallback(
    async (input: {
      name: string;
      country: string;
      city: string;
      baseUrl: string;
      mode?: 'speedly' | 'librespeed-php';
    }) => {
      const created = addCustomServer(input);
      const updated = getAllServers();
      setServers(updated);
      const health = await checkServerHealth(created);
      setHealthMap((prev) => ({ ...prev, [created.id]: health }));
      updateSettings({ autoSelectServer: false, preferredServerId: created.id });
      return created;
    },
    [updateSettings],
  );

  const deleteServer = useCallback(
    (serverId: string) => {
      removeCustomServer(serverId);
      const updated = getAllServers();
      setServers(updated);
      if (settings.preferredServerId === serverId) {
        updateSettings({ preferredServerId: null, autoSelectServer: true });
      }
    },
    [settings.preferredServerId, updateSettings],
  );

  return (
    <ServersContext.Provider
      value={{
        servers,
        healthMap,
        checkingHealth,
        selectedServer,
        selectServer,
        refreshHealth,
        addServer,
        deleteServer,
      }}
    >
      {children}
    </ServersContext.Provider>
  );
};

export function useServers(): ServersContextValue {
  const ctx = useContext(ServersContext);
  if (!ctx) throw new Error('useServers must be used within ServersProvider');
  return ctx;
}
