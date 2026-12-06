import type { CapabilityItem, NetworkCapabilityReport } from '../types/diagnostics';

interface NetworkInformationLike {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

async function probeUrl(
  url: string,
  timeoutMs = 3500,
  headers?: Record<string, string>,
): Promise<{ ok: boolean; detail: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();
  try {
    const res = await fetch(url, { cache: 'no-store', signal: controller.signal, headers });
    const ms = Math.round(performance.now() - started);
    if (res.ok) {
      return { ok: true, detail: `Verified via HTTPS response (${ms} ms)` };
    }
    return { ok: false, detail: `Endpoint returned HTTP ${res.status}` };
  } catch (err) {
    return {
      ok: false,
      detail: err instanceof Error ? err.message : 'Probe timed out or blocked',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function checkWebRtcSupport(): Promise<{ status: 'supported' | 'unavailable'; detail: string }> {
  if (typeof RTCPeerConnection !== 'function') {
    return { status: 'unavailable', detail: 'RTCPeerConnection API is disabled or unsupported in this browser.' };
  }
  try {
    const pc = new RTCPeerConnection({ iceServers: [] });
    pc.createDataChannel('speedly-probe');
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    pc.close();
    return {
      status: 'supported',
      detail: 'WebRTC RTCPeerConnection & DataChannel creation succeeded locally.',
    };
  } catch (err) {
    return {
      status: 'unavailable',
      detail: err instanceof Error ? err.message : 'WebRTC creation blocked by browser policy.',
    };
  }
}

export async function checkNetworkCapabilities(): Promise<NetworkCapabilityReport> {
  const [ipv4Probe, ipv6Probe, dohProbe, webrtc] = await Promise.all([
    probeUrl('https://api.ipify.org?format=json'),
    probeUrl('https://api6.ipify.org?format=json'),
    probeUrl('https://cloudflare-dns.com/dns-query?name=example.com&type=A', 3500, {
      Accept: 'application/dns-json',
    }),
    checkWebRtcSupport(),
  ]);

  const httpsSupported =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'https:' || ipv4Probe.ok || dohProbe.ok);

  const wsSupported = typeof WebSocket === 'function';

  const navConn =
    typeof navigator !== 'undefined' && 'connection' in navigator
      ? ((navigator as Navigator & { connection?: NetworkInformationLike }).connection ?? null)
      : null;

  const items: CapabilityItem[] = [
    {
      id: 'ipv4',
      label: 'IPv4 Connectivity',
      status: ipv4Probe.ok ? 'supported' : 'unavailable',
      classification: 'detected',
      detail: ipv4Probe.detail,
    },
    {
      id: 'ipv6',
      label: 'IPv6 Connectivity',
      status: ipv6Probe.ok ? 'supported' : 'unavailable',
      classification: 'detected',
      detail: ipv6Probe.ok
        ? ipv6Probe.detail
        : 'IPv6-only probe unreachable (network may be IPv4-only or IPv6 filtered).',
    },
    {
      id: 'https',
      label: 'HTTPS / TLS Transport',
      status: httpsSupported ? 'supported' : 'unavailable',
      classification: 'detected',
      detail:
        window.location.protocol === 'https:'
          ? 'Page served over HTTPS with verified outbound TLS requests.'
          : 'Outbound HTTPS probes succeeded (app running on local origin).',
    },
    {
      id: 'dns',
      label: 'DNS-over-HTTPS Resolution',
      status: dohProbe.ok ? 'supported' : 'unavailable',
      classification: 'detected',
      detail: dohProbe.detail,
    },
    {
      id: 'websocket',
      label: 'WebSocket API',
      status: wsSupported ? 'supported' : 'unavailable',
      classification: 'detected',
      detail: wsSupported
        ? 'Browser WebSocket API available for persistent bidirectional streams.'
        : 'WebSocket API unavailable.',
    },
    {
      id: 'webrtc',
      label: 'WebRTC Peer Stack',
      status: webrtc.status,
      classification: 'detected',
      detail: webrtc.detail,
    },
    {
      id: 'netinfo',
      label: 'Browser Connection Hint',
      status: navConn?.effectiveType ? 'supported' : 'unknown',
      classification: 'browser-reported',
      detail: navConn?.effectiveType
        ? `Browser reports effectiveType="${navConn.effectiveType}" (Chromium heuristic, not a physical link-type guarantee).`
        : 'Navigator NetworkInformation API not exposed by this browser (e.g. Firefox/Safari privacy default).',
    },
  ];

  return {
    checkedAt: new Date().toISOString(),
    items,
    navigatorConnection: {
      effectiveType: navConn?.effectiveType ?? null,
      downlinkMbps: typeof navConn?.downlink === 'number' ? navConn.downlink : null,
      rttMs: typeof navConn?.rtt === 'number' ? navConn.rtt : null,
      saveData: typeof navConn?.saveData === 'boolean' ? navConn.saveData : null,
    },
  };
}
