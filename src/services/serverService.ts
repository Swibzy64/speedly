import { ENV_CONFIG } from '../config/env';
import type { ServerHealth, SpeedTestServer } from '../types/server';
import { isRecord, isValidHttpUrl } from '../utils/validation';
import { loadCustomServers, saveCustomServers } from './storage';

export function getAllServers(): SpeedTestServer[] {
  const custom = loadCustomServers();
  const map = new Map<string, SpeedTestServer>();
  for (const srv of ENV_CONFIG.configuredServers) {
    map.set(srv.id, srv);
  }
  for (const srv of custom) {
    map.set(srv.id, srv);
  }
  return Array.from(map.values());
}

export function addCustomServer(input: {
  name: string;
  country: string;
  city: string;
  baseUrl: string;
  mode?: 'speedly' | 'librespeed-php';
}): SpeedTestServer {
  if (!isValidHttpUrl(input.baseUrl)) {
    throw new Error('Server URL must start with https:// or http://');
  }
  const cleanUrl = input.baseUrl.trim().replace(/\/+$/, '');
  const isPhp = input.mode === 'librespeed-php';
  const server: SpeedTestServer = {
    id: `custom-${Date.now().toString(36)}`,
    name: input.name.trim() || 'Custom Node',
    country: input.country.trim() || 'Custom',
    countryCode: (input.country.trim().slice(0, 3) || 'CUS').toUpperCase(),
    city: input.city.trim() || 'Custom Endpoint',
    baseUrl: cleanUrl,
    dlPath: isPhp ? '/backend/garbage.php' : '/garbage',
    ulPath: isPhp ? '/backend/empty.php' : '/empty',
    pingPath: isPhp ? '/backend/empty.php' : '/empty',
    ipPath: isPhp ? '/backend/getIP.php' : '/ip',
    healthPath: isPhp ? '/backend/empty.php' : '/health',
    isCustom: true,
    providerNote: 'User-configured test node',
  };

  const existing = loadCustomServers();
  saveCustomServers([...existing, server]);
  return server;
}

export function removeCustomServer(serverId: string): void {
  const existing = loadCustomServers().filter((s) => s.id !== serverId);
  saveCustomServers(existing);
}

export async function checkServerHealth(server: SpeedTestServer): Promise<ServerHealth> {
  const checkedAt = new Date().toISOString();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);
  const sep = server.healthPath.includes('?') ? '&' : '?';
  const url = `${server.baseUrl}${server.healthPath}${sep}r=${Date.now()}`;

  try {
    // Perform two probes: warm-up TCP/TLS, then measure clean RTT
    const warmupRes = await fetch(url, { cache: 'no-store', signal: controller.signal });
    if (!warmupRes.ok) {
      return {
        serverId: server.id,
        status: 'offline',
        latencyMs: null,
        checkedAt,
        capabilities: [],
        error: `HTTP ${warmupRes.status}`,
      };
    }

    let capabilities: string[] = ['download', 'upload', 'ping'];
    const contentType = warmupRes.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      try {
        const json: unknown = await warmupRes.json();
        if (isRecord(json) && Array.isArray(json.capabilities)) {
          capabilities = json.capabilities.filter((c): c is string => typeof c === 'string');
        }
      } catch {
        // ignore non-json
      }
    }

    const pingUrl = `${server.baseUrl}${server.pingPath}?r=${Date.now()}`;
    const start = performance.now();
    const pingRes = await fetch(pingUrl, { cache: 'no-store', signal: controller.signal });
    const latencyMs = performance.now() - start;

    if (!pingRes.ok) {
      return {
        serverId: server.id,
        status: 'degraded',
        latencyMs: null,
        checkedAt,
        capabilities,
        error: `Ping endpoint returned HTTP ${pingRes.status}`,
      };
    }

    return {
      serverId: server.id,
      status: latencyMs > 450 ? 'degraded' : 'online',
      latencyMs,
      checkedAt,
      capabilities,
    };
  } catch (err) {
    return {
      serverId: server.id,
      status: 'offline',
      latencyMs: null,
      checkedAt,
      capabilities: [],
      error: err instanceof Error ? err.message : 'Server unreachable',
    };
  } finally {
    clearTimeout(timer);
  }
}

export function pickFastestOnlineServer(
  servers: SpeedTestServer[],
  healthMap: Record<string, ServerHealth>,
): SpeedTestServer | null {
  const online = servers
    .map((server) => ({ server, health: healthMap[server.id] }))
    .filter((entry) => entry.health && entry.health.status === 'online' && entry.health.latencyMs !== null);

  if (online.length === 0) {
    const degraded = servers.find((s) => healthMap[s.id]?.status === 'degraded');
    return degraded ?? null;
  }

  online.sort((a, b) => (a.health!.latencyMs ?? Infinity) - (b.health!.latencyMs ?? Infinity));
  return online[0].server;
}
