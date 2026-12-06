export type ServerStatus = 'online' | 'degraded' | 'offline' | 'untested';

export interface SpeedTestServer {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  city: string;
  baseUrl: string;
  dlPath: string;
  ulPath: string;
  pingPath: string;
  ipPath: string;
  healthPath: string;
  isCustom?: boolean;
  providerNote?: string;
}

export interface ServerHealth {
  serverId: string;
  status: ServerStatus;
  latencyMs: number | null;
  checkedAt: string;
  capabilities: string[];
  error?: string;
}
