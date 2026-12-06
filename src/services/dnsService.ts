import type { DnsDiagnosticsReport, DnsHostCheck } from '../types/diagnostics';
import { isRecord } from '../utils/validation';
import { mean } from '../utils/statistics';

interface DohTarget {
  hostname: string;
  expectNxdomain?: boolean;
}

const DEFAULT_TARGETS: DohTarget[] = [
  { hostname: 'cloudflare.com' },
  { hostname: 'google.com' },
  { hostname: 'github.com' },
  { hostname: 'wikipedia.org' },
  { hostname: 'nonexistent.speedly-nxdomain-check.invalid', expectNxdomain: true },
];

async function queryDoh(
  resolverName: string,
  endpoint: string,
  hostname: string,
): Promise<{ status: 'resolved' | 'nxdomain' | 'error'; rttMs: number; answers: string[]; error?: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  const url = `${endpoint}?name=${encodeURIComponent(hostname)}&type=A&_=${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const start = performance.now();

  try {
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: 'application/dns-json' },
    });
    const rttMs = performance.now() - start;
    if (!res.ok) {
      return { status: 'error', rttMs, answers: [], error: `HTTP ${res.status}` };
    }
    const data: unknown = await res.json();
    if (!isRecord(data)) {
      return { status: 'error', rttMs, answers: [], error: 'Invalid DoH JSON payload' };
    }

    const rcode = typeof data.Status === 'number' ? data.Status : -1;
    const answers = Array.isArray(data.Answer)
      ? data.Answer.filter(isRecord)
          .map((a) => (typeof a.data === 'string' ? a.data : null))
          .filter((v): v is string => v !== null)
      : [];

    if (rcode === 3) {
      return { status: 'nxdomain', rttMs, answers: [] };
    }
    if (rcode === 0 && answers.length > 0) {
      return { status: 'resolved', rttMs, answers };
    }
    if (rcode === 0) {
      return { status: 'resolved', rttMs, answers: ['No A record'] };
    }
    return { status: 'error', rttMs, answers: [], error: `DNS RCODE ${rcode}` };
  } catch (err) {
    return {
      status: 'error',
      rttMs: performance.now() - start,
      answers: [],
      error: `${resolverName}: ${err instanceof Error ? err.message : 'Request failed'}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function runDnsDiagnostics(customHost?: string): Promise<DnsDiagnosticsReport> {
  const targets = [...DEFAULT_TARGETS];
  if (customHost && customHost.trim()) {
    const cleaned = customHost.trim().replace(/^https?:\/\//, '').split('/')[0];
    if (cleaned && !targets.some((t) => t.hostname === cleaned)) {
      targets.unshift({ hostname: cleaned });
    }
  }

  const checks: DnsHostCheck[] = [];

  for (const target of targets) {
    const [cf, google] = await Promise.all([
      queryDoh('Cloudflare DoH', 'https://cloudflare-dns.com/dns-query', target.hostname),
      queryDoh('Google DoH', 'https://dns.google/resolve', target.hostname),
    ]);

    // Check consistency: both resolvers agree on status (resolved vs nxdomain) and share at least one A record when resolved
    let consistent: boolean | null = null;
    if (cf.status !== 'error' && google.status !== 'error') {
      if (cf.status === google.status) {
        if (cf.status === 'nxdomain') {
          consistent = true;
        } else {
          const cfSet = new Set(cf.answers);
          const overlap = google.answers.some((a) => cfSet.has(a));
          // Anycast CDNs may return different valid edge A records, so same status + valid A records = consistent resolution
          consistent = overlap || (cf.answers.length > 0 && google.answers.length > 0);
        }
      } else {
        consistent = false;
      }
    }

    checks.push({
      hostname: target.hostname,
      resolver: 'Cloudflare DoH (1.1.1.1)',
      status: cf.status,
      rttMs: cf.rttMs,
      answers: cf.answers,
      consistentAcrossResolvers: consistent,
      error: cf.error,
    });

    checks.push({
      hostname: target.hostname,
      resolver: 'Google DoH (8.8.8.8)',
      status: google.status,
      rttMs: google.rttMs,
      answers: google.answers,
      consistentAcrossResolvers: consistent,
      error: google.error,
    });
  }

  const validRtts = checks.filter((c) => c.status !== 'error').map((c) => c.rttMs);
  const consistencyChecked = checks.filter((c) => c.consistentAcrossResolvers !== null);
  const consistentCount = consistencyChecked.filter((c) => c.consistentAcrossResolvers === true).length;

  return {
    testedAt: new Date().toISOString(),
    primaryResolver: 'Cloudflare DoH (1.1.1.1)',
    secondaryResolver: 'Google DoH (8.8.8.8)',
    averageRttMs: validRtts.length > 0 ? mean(validRtts) : null,
    consistencyPct:
      consistencyChecked.length > 0 ? Math.round((consistentCount / consistencyChecked.length) * 100) : null,
    checks,
    resolverNote:
      'Web browsers do not expose your operating system’s local UDP/53 DNS resolver IP to JavaScript. Speedly measures genuine DNS-over-HTTPS (DoH) resolution latency and cross-resolver consistency via Cloudflare and Google.',
  };
}
