import type { IpInfo } from '../types/diagnostics';
import { asNonEmptyString, isRecord } from '../utils/validation';

async function fetchJsonWithTimeout(
  url: string,
  timeoutMs = 4500,
  acceptHeader = 'application/json',
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
      headers: { Accept: acceptHeader },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchIpAddress(endpoint: string): Promise<string | null> {
  try {
    const data = await fetchJsonWithTimeout(endpoint, 3500);
    if (isRecord(data)) {
      return asNonEmptyString(data.ip, 64);
    }
    return null;
  } catch {
    return null;
  }
}

function toReverseDnsName(ip: string): string | null {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) {
    return `${ip.split('.').reverse().join('.')}.in-addr.arpa`;
  }
  if (ip.includes(':')) {
    // Expand IPv6 for ip6.arpa PTR query
    const halves = ip.split('::');
    const left = halves[0] ? halves[0].split(':') : [];
    const right = halves[1] ? halves[1].split(':') : [];
    const missing = 8 - (left.length + right.length);
    if (missing < 0) return null;
    const full = [...left, ...Array(missing).fill('0'), ...right].map((g) => g.padStart(4, '0'));
    const nibbles = full.join('').split('').reverse().join('.');
    return `${nibbles}.ip6.arpa`;
  }
  return null;
}

async function lookupReverseDns(ip: string | null): Promise<string | null> {
  if (!ip) return null;
  const ptrDomain = toReverseDnsName(ip);
  if (!ptrDomain) return null;
  const endpoints = [
    {
      url: `https://dns.google/resolve?name=${encodeURIComponent(ptrDomain)}&type=PTR`,
      accept: 'application/json',
    },
    {
      url: `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(ptrDomain)}&type=PTR`,
      accept: 'application/dns-json',
    },
  ];
  for (const ep of endpoints) {
    try {
      const data = await fetchJsonWithTimeout(ep.url, 3500, ep.accept);
      if (isRecord(data) && Array.isArray(data.Answer) && data.Answer.length > 0) {
        const first = data.Answer[0];
        if (isRecord(first)) {
          const ptr = asNonEmptyString(first.data, 200);
          return ptr ? ptr.replace(/\.$/, '') : null;
        }
      }
      return null;
    } catch {
      // Try next DoH endpoint
    }
  }
  return null;
}

export async function fetchIpInformation(): Promise<IpInfo> {
  const [ipv4, ipv6] = await Promise.all([
    fetchIpAddress('https://api.ipify.org?format=json'),
    fetchIpAddress('https://api6.ipify.org?format=json'),
  ]);

  let isp: string | null = null;
  let org: string | null = null;
  let asn: string | null = null;
  let country: string | null = null;
  let countryCode: string | null = null;
  let region: string | null = null;
  let city: string | null = null;
  let timezone: string | null = null;
  let detectedIp: string | null = ipv4 || ipv6;
  let provider = 'Unavailable';

  // Primary trusted HTTPS IP intelligence provider: ipwho.is
  try {
    const raw = await fetchJsonWithTimeout('https://ipwho.is/', 5000);
    if (isRecord(raw) && raw.success !== false) {
      detectedIp = asNonEmptyString(raw.ip, 64) || detectedIp;
      country = asNonEmptyString(raw.country, 80);
      countryCode = asNonEmptyString(raw.country_code, 8);
      region = asNonEmptyString(raw.region, 80);
      city = asNonEmptyString(raw.city, 80);
      if (isRecord(raw.connection)) {
        isp = asNonEmptyString(raw.connection.isp, 120);
        org = asNonEmptyString(raw.connection.org, 120);
        const asnNum = raw.connection.asn;
        if (typeof asnNum === 'number' && Number.isFinite(asnNum)) {
          asn = `AS${asnNum}`;
        } else {
          asn = asNonEmptyString(asnNum, 32);
        }
      }
      if (isRecord(raw.timezone)) {
        timezone = asNonEmptyString(raw.timezone.id, 64);
      }
      provider = 'ipwho.is';
    }
  } catch {
    // Fall back to ipapi.co
  }

  // Fallback HTTPS provider: ipapi.co
  if (provider === 'Unavailable') {
    try {
      const raw = await fetchJsonWithTimeout('https://ipapi.co/json/', 5000);
      if (isRecord(raw) && !raw.error) {
        detectedIp = asNonEmptyString(raw.ip, 64) || detectedIp;
        isp = asNonEmptyString(raw.org, 120);
        org = asNonEmptyString(raw.org, 120);
        asn = asNonEmptyString(raw.asn, 32);
        country = asNonEmptyString(raw.country_name, 80);
        countryCode = asNonEmptyString(raw.country_code, 8);
        region = asNonEmptyString(raw.region, 80);
        city = asNonEmptyString(raw.city, 80);
        timezone = asNonEmptyString(raw.timezone, 64);
        provider = 'ipapi.co';
      }
    } catch {
      // Keep graceful unavailable state
    }
  }

  const primaryIp = ipv4 || detectedIp || ipv6;
  const reverseDns = await lookupReverseDns(primaryIp);

  return {
    ipv4: ipv4 || (detectedIp && !detectedIp.includes(':') ? detectedIp : null),
    ipv6: ipv6 || (detectedIp && detectedIp.includes(':') ? detectedIp : null),
    isp,
    org,
    asn,
    country,
    countryCode,
    region,
    city,
    timezone,
    reverseDns,
    provider,
    fetchedAt: new Date().toISOString(),
  };
}
