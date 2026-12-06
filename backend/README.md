# Speedly Node — Speed Test & Results Backend

`speedly-node` is a lightweight, zero-dependency Node.js server implementing LibreSpeed-compatible speed-test endpoints plus an optional privacy-sanitized shareable results API.

> **Architecture note:** Never use Netlify static hosting as a high-bandwidth speed-test server. Deploy the Speedly frontend to Netlify, and deploy one or more `speedly-node` (or official LibreSpeed) instances on dedicated compute (VPS, Fly.io, Railway, Render, Docker, etc.) with adequate network bandwidth.

## Endpoints

- `GET /health` — Health & capability metadata (`200 OK`, CORS enabled)
- `GET /garbage?ckSize=4` (and `/backend/garbage.php`) — Streams `ckSize` MiB (1–100) of pre-generated incompressible random bytes for genuine download throughput testing
- `GET|POST /empty` (and `/backend/empty.php`) — Zero-body ping and upload sink endpoint
- `GET /ip` (and `/backend/getIP.php`) — Client IP reflection (`processedString`)
- `POST /api/results` — Stores a privacy-sanitized speed test summary (strips IP addresses) and returns a short ID
- `GET /api/results/:id` — Retrieves a shared result by ID

## Local Development

```bash
cd backend
node server.mjs
# Listens on http://0.0.0.0:8787
```

Environment variables:
- `PORT` (default `8787`)
- `HOST` (default `0.0.0.0`)
- `ALLOWED_ORIGIN` (default `*`, or comma-separated origins such as `https://speedly.example.com`)

## Production Reverse Proxy Notes

If running behind Nginx or Caddy:
1. Disable response buffering (`proxy_buffering off;` / `proxy_request_buffering off;`) so upload/download streams reflect live wire speed.
2. Disable gzip/brotli compression on `/garbage` and `/backend/garbage.php`.
3. Allow large request bodies (`client_max_body_size 128M;`) for high-speed upload streams.
4. Enable TLS (HTTPS) so browser mixed-content rules allow connections from your HTTPS Netlify frontend.
