import type { SpeedTestServer } from '../types/server';

const DEFAULT_PATHS = {
  dlPath: '/garbage',
  ulPath: '/empty',
  pingPath: '/empty',
  ipPath: '/ip',
  healthPath: '/health',
};

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}

function parseConfiguredServers(): SpeedTestServer[] {
  const servers: SpeedTestServer[] = [];
  const rawList = import.meta.env.VITE_SPEEDTEST_SERVERS as string | undefined;

  if (rawList && rawList.trim()) {
    try {
      const parsed = JSON.parse(rawList);
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          if (
            entry &&
            typeof entry.id === 'string' &&
            typeof entry.name === 'string' &&
            typeof entry.baseUrl === 'string' &&
            entry.baseUrl.startsWith('http')
          ) {
            servers.push({
              id: entry.id,
              name: entry.name,
              country: typeof entry.country === 'string' ? entry.country : 'Configured',
              countryCode: typeof entry.countryCode === 'string' ? entry.countryCode : 'NET',
              city: typeof entry.city === 'string' ? entry.city : 'Edge Node',
              baseUrl: normalizeBaseUrl(entry.baseUrl),
              dlPath: typeof entry.dlPath === 'string' ? entry.dlPath : DEFAULT_PATHS.dlPath,
              ulPath: typeof entry.ulPath === 'string' ? entry.ulPath : DEFAULT_PATHS.ulPath,
              pingPath: typeof entry.pingPath === 'string' ? entry.pingPath : DEFAULT_PATHS.pingPath,
              ipPath: typeof entry.ipPath === 'string' ? entry.ipPath : DEFAULT_PATHS.ipPath,
              healthPath: typeof entry.healthPath === 'string' ? entry.healthPath : DEFAULT_PATHS.healthPath,
              providerNote:
                typeof entry.providerNote === 'string'
                  ? entry.providerNote
                  : 'Configured via VITE_SPEEDTEST_SERVERS',
            });
          }
        }
      }
    } catch {
      // Ignore malformed JSON in env cleanly
    }
  }

  const defaultUrl =
    (import.meta.env.VITE_DEFAULT_SERVER_URL as string | undefined) || 'https://speedly-rvyx.onrender.com';
  if (defaultUrl && defaultUrl.trim().startsWith('http')) {
    const cleanUrl = normalizeBaseUrl(defaultUrl);
    if (!servers.some((s) => s.baseUrl === cleanUrl)) {
      servers.unshift({
        id: 'env-default',
        name: (import.meta.env.VITE_DEFAULT_SERVER_NAME as string) || 'Speedly Global Node',
        country: (import.meta.env.VITE_DEFAULT_SERVER_COUNTRY as string) || 'United States',
        countryCode: 'US',
        city: (import.meta.env.VITE_DEFAULT_SERVER_CITY as string) || 'Oregon',
        baseUrl: cleanUrl,
        ...DEFAULT_PATHS,
        providerNote: import.meta.env.VITE_DEFAULT_SERVER_URL
          ? 'Configured via VITE_DEFAULT_SERVER_URL'
          : 'Default Speedly Render node',
      });
    }
  }

  // In local development, expose the companion backend candidate if running on localhost
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if ((host === 'localhost' || host === '127.0.0.1') && !servers.some((s) => s.baseUrl === 'http://localhost:8787')) {
      servers.push({
        id: 'local-speedly-node',
        name: 'Local Speedly Node',
        country: 'Localhost',
        countryCode: 'LOC',
        city: '127.0.0.1:8787',
        baseUrl: 'http://localhost:8787',
        ...DEFAULT_PATHS,
        providerNote: 'Local companion backend (npm run dev:backend). Health-checked live.',
      });
    }
  }

  return servers;
}

export const ENV_CONFIG = {
  resultsApiUrl: normalizeBaseUrl((import.meta.env.VITE_RESULTS_API_URL as string) || ''),
  configuredServers: parseConfiguredServers(),
  operator: {
    name: (import.meta.env.VITE_OPERATOR_NAME as string) || 'Speedly Platform Operator (Configure VITE_OPERATOR_NAME)',
    contactEmail: (import.meta.env.VITE_CONTACT_EMAIL as string) || 'configure-contact@example.com',
    contactUrl: (import.meta.env.VITE_CONTACT_URL as string) || 'https://github.com/your-org/speedly',
    privacyUpdated: (import.meta.env.VITE_PRIVACY_UPDATED as string) || '2026-12-06',
  },
};
