export interface IpInfo {
  ipv4: string | null;
  ipv6: string | null;
  isp: string | null;
  org: string | null;
  asn: string | null;
  country: string | null;
  countryCode: string | null;
  region: string | null;
  city: string | null;
  timezone: string | null;
  reverseDns: string | null;
  provider: string;
  fetchedAt: string;
}

export interface DnsHostCheck {
  hostname: string;
  resolver: string;
  status: 'resolved' | 'nxdomain' | 'error';
  rttMs: number;
  answers: string[];
  consistentAcrossResolvers: boolean | null;
  error?: string;
}

export interface DnsDiagnosticsReport {
  testedAt: string;
  primaryResolver: string;
  secondaryResolver: string;
  averageRttMs: number | null;
  consistencyPct: number | null;
  checks: DnsHostCheck[];
  resolverNote: string;
}

export interface CapabilityItem {
  id: string;
  label: string;
  status: 'supported' | 'unavailable' | 'unknown';
  classification: 'detected' | 'browser-reported';
  detail: string;
}

export interface NetworkCapabilityReport {
  checkedAt: string;
  items: CapabilityItem[];
  navigatorConnection: {
    effectiveType: string | null;
    downlinkMbps: number | null;
    rttMs: number | null;
    saveData: boolean | null;
  };
}
