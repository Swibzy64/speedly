import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '0.0.0.0';
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';
const DATA_DIR = path.join(__dirname, 'data');
const RESULTS_FILE = path.join(DATA_DIR, 'results.json');
const MAX_STORED_RESULTS = 2000;

// Pre-generate 1 MiB of cryptographically random incompressible payload so HTTP/TLS compression
// or ISP caching proxies cannot artificially inflate download throughput.
const CHUNK_SIZE = 1024 * 1024;
const INCOMPRESSIBLE_CHUNK = crypto.randomBytes(CHUNK_SIZE);

/** @type {Map<string, object>} */
const resultsStore = new Map();

async function loadStoredResults() {
  try {
    const raw = await fs.readFile(RESULTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        if (item && typeof item.id === 'string') {
          resultsStore.set(item.id, item);
        }
      }
    }
  } catch {
    // First run or missing file — ignore cleanly
  }
}

async function persistResults() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const entries = Array.from(resultsStore.values()).slice(-MAX_STORED_RESULTS);
    await fs.writeFile(RESULTS_FILE, JSON.stringify(entries, null, 2), 'utf8');
  } catch (err) {
    console.error('[speedly-node] Failed to persist results:', err);
  }
}

function setCorsHeaders(req, res) {
  const origin = req.headers.origin;
  if (ALLOWED_ORIGIN === '*') {
    res.setHeader('Access-Control-Allow-Origin', '*');
  } else if (origin && ALLOWED_ORIGIN.split(',').map((s) => s.trim()).includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Cache-Control, Pragma');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Length, X-Speedly-Node');
  res.setHeader('Timing-Allow-Origin', '*');
  res.setHeader('X-Speedly-Node', '1.0.0');
}

function setNoCacheHeaders(res) {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
}

function extractClientIp(req) {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return cfIp.trim();
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', Buffer.byteLength(body));
  res.end(body);
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(text));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeSharePayload(input) {
  if (!input || typeof input !== 'object') return null;
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
  const str = (v, max = 120) => (typeof v === 'string' ? v.slice(0, max) : null);

  const downloadMbps = num(input.downloadMbps);
  const uploadMbps = num(input.uploadMbps);
  const pingAvgMs = num(input.pingAvgMs);
  const jitterAvgMs = num(input.jitterAvgMs);

  if (downloadMbps === null || uploadMbps === null || pingAvgMs === null || jitterAvgMs === null) {
    return null;
  }

  // Strictly omit IP addresses and precise client coordinates from public share records
  return {
    id: crypto.randomBytes(6).toString('base64url'),
    createdAt: new Date().toISOString(),
    timestamp: str(input.timestamp, 64) || new Date().toISOString(),
    downloadMbps,
    downloadAvgMbps: num(input.downloadAvgMbps) ?? downloadMbps,
    downloadMaxMbps: num(input.downloadMaxMbps) ?? downloadMbps,
    uploadMbps,
    uploadAvgMbps: num(input.uploadAvgMbps) ?? uploadMbps,
    uploadMaxMbps: num(input.uploadMaxMbps) ?? uploadMbps,
    pingIdleMs: num(input.pingIdleMs) ?? pingAvgMs,
    pingMinMs: num(input.pingMinMs) ?? pingAvgMs,
    pingAvgMs,
    pingMaxMs: num(input.pingMaxMs) ?? pingAvgMs,
    pingDownloadLoadedMs: num(input.pingDownloadLoadedMs),
    pingUploadLoadedMs: num(input.pingUploadLoadedMs),
    jitterAvgMs,
    jitterMaxMs: num(input.jitterMaxMs) ?? jitterAvgMs,
    packetLossPct: num(input.packetLossPct),
    serverName: str(input.serverName, 80) || 'Unknown server',
    serverLocation: str(input.serverLocation, 80) || 'Unknown location',
    isp: str(input.isp, 80),
    durationSeconds: num(input.durationSeconds),
    score: input.score && typeof input.score === 'object' ? {
      overall: num(input.score.overall),
      rating: str(input.score.rating, 40),
      download: num(input.score.download),
      upload: num(input.score.upload),
      latency: num(input.score.latency),
      stability: num(input.score.stability),
    } : null,
  };
}

await loadStoredResults();

const server = http.createServer(async (req, res) => {
  setCorsHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // Health endpoints
  if (pathname === '/health' || pathname === '/api/health') {
    setNoCacheHeaders(res);
    sendJson(res, 200, {
      status: 'ok',
      service: 'speedly-node',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      capabilities: ['download', 'upload', 'ping', 'ip', 'share'],
    });
    return;
  }

  // LibreSpeed-compatible ping & upload receiver
  if (
    pathname === '/empty' ||
    pathname === '/backend/empty.php' ||
    pathname === '/api/empty'
  ) {
    setNoCacheHeaders(res);
    if (req.method === 'POST' || req.method === 'PUT') {
      req.on('data', () => {});
      req.on('end', () => {
        res.statusCode = 200;
        res.setHeader('Content-Length', '0');
        res.end();
      });
      req.on('error', () => {
        if (!res.headersSent) {
          res.statusCode = 400;
          res.end();
        }
      });
      return;
    }
    res.statusCode = 200;
    res.setHeader('Content-Length', '0');
    res.end();
    return;
  }

  // LibreSpeed-compatible incompressible download payload generator
  if (
    pathname === '/garbage' ||
    pathname === '/backend/garbage.php' ||
    pathname === '/api/garbage'
  ) {
    setNoCacheHeaders(res);
    const requestedMb = Number(parsedUrl.searchParams.get('ckSize') || '4');
    const chunks = Math.min(Math.max(Number.isFinite(requestedMb) ? Math.floor(requestedMb) : 4, 1), 100);
    const totalBytes = chunks * CHUNK_SIZE;

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', 'attachment; filename=random.dat');
    res.setHeader('Content-Transfer-Encoding', 'binary');
    res.setHeader('Content-Length', String(totalBytes));

    let sent = 0;
    let aborted = false;
    req.on('close', () => {
      aborted = true;
    });

    function writeNext() {
      while (sent < chunks && !aborted) {
        const ok = res.write(INCOMPRESSIBLE_CHUNK);
        sent += 1;
        if (!ok) {
          res.once('drain', writeNext);
          return;
        }
      }
      if (!aborted) {
        res.end();
      }
    }

    writeNext();
    return;
  }

  // LibreSpeed-compatible client IP endpoint
  if (
    pathname === '/ip' ||
    pathname === '/backend/getIP.php' ||
    pathname === '/api/ip'
  ) {
    setNoCacheHeaders(res);
    const ip = extractClientIp(req);
    sendJson(res, 200, {
      processedString: ip,
      rawIspInfo: '',
    });
    return;
  }

  // Optional shareable result endpoints
  if (pathname === '/api/results' && req.method === 'POST') {
    setNoCacheHeaders(res);
    try {
      const rawBody = await readJsonBody(req);
      const sanitized = sanitizeSharePayload(rawBody);
      if (!sanitized) {
        sendJson(res, 400, { error: 'Invalid speed test result payload' });
        return;
      }
      resultsStore.set(sanitized.id, sanitized);
      if (resultsStore.size > MAX_STORED_RESULTS) {
        const oldestKey = resultsStore.keys().next().value;
        if (oldestKey) resultsStore.delete(oldestKey);
      }
      await persistResults();
      sendJson(res, 201, { id: sanitized.id, result: sanitized });
    } catch (err) {
      sendJson(res, 400, { error: err instanceof Error ? err.message : 'Bad request' });
    }
    return;
  }

  if (pathname.startsWith('/api/results/') && req.method === 'GET') {
    setNoCacheHeaders(res);
    const id = pathname.slice('/api/results/'.length).trim();
    const record = resultsStore.get(id);
    if (!record) {
      sendJson(res, 404, { error: 'Shared result not found' });
      return;
    }
    sendJson(res, 200, record);
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, HOST, () => {
  console.log(`[speedly-node] Listening on http://${HOST}:${PORT}`);
  console.log('[speedly-node] Endpoints: /health, /garbage, /empty, /ip, /api/results');
});
