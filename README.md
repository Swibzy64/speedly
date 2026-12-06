# Speedly — Understand your connection

Speedly is an internet intelligence, speed-testing, and network diagnostics platform built with React, TypeScript, Vite, Tailwind CSS, Recharts, and Lucide React.

---

## Architecture Overview

Speedly separates **frontend hosting**, **speed-testing infrastructure**, and **optional share storage**:

1. **Static Frontend (`src/` → `dist/`)** — Hosted on Netlify as a static SPA with `netlify.toml` security headers and client-side routing fallback.
2. **Speed-Test Node (`backend/server.mjs`)** — A lightweight, LibreSpeed-compatible HTTP server providing incompressible random download streams (`/garbage` / `/backend/garbage.php`), zero-body ping & upload sinks (`/empty` / `/backend/empty.php`), IP reflection (`/ip` / `/backend/getIP.php`), and health checks (`/health`).
3. **Optional Results API (`POST/GET /api/results`)** — Included in `backend/server.mjs` (or configurable separately via `VITE_RESULTS_API_URL`) to generate privacy-sanitized shareable result links without exposing client IP addresses.

> **Important:** Never attempt to use Netlify static hosting or serverless functions as a high-bandwidth speed-test server. Deploy one or more `speedly-node` (or standard LibreSpeed) instances on dedicated compute (VPS, Fly.io, Railway, Render, or Docker) and point the frontend to them.

---

## Features

- **Genuine Multi-Stream Speed Test Engine**: Real HTTP streaming downloads (`fetch` ReadableStream) with incompressible bytes, parallel `XMLHttpRequest` uploads, idle ping, download-loaded and upload-loaded RTT, consecutive RTT jitter, and transparent HTTP-probe reliability caveats.
- **Transparent Speedly Score (0–100)**: Weighted breakdown across Download (30%), Upload (20%), Latency (25%), and Stability (25%), with inspectable formulas and an insufficient-data guard.
- **6-Module Network Diagnostics**:
  - **A. IP Information**: Public IPv4, IPv6, ISP, ASN, approximate country/city, Reverse DNS (PTR via DoH), dual-stack support.
  - **B. DNS Diagnostics**: Live DNS-over-HTTPS (Cloudflare + Google DoH) resolution timing, multi-host tests, NXDOMAIN verification, and cross-resolver consistency.
  - **C. Latency Diagnostics**: Live 15-probe RTT sampling, min/avg/max, jitter, and chart.
  - **D. Connection Stability**: Throughput COV%, latency standard deviation, and probe interruptions.
  - **E. Bufferbloat**: Idle vs download-loaded vs upload-loaded latency grading (`A+` through `F`).
  - **F. Network Capability**: Detected capabilities (IPv4, IPv6, HTTPS, DoH, WebSocket, WebRTC) clearly distinguished from browser-reported hints (`navigator.connection`).
- **Analytics, History & Comparison**: Local-first IndexedDB storage (with localStorage fallback), interactive Recharts trends, range filters, CSV/JSON exports, and side-by-side connection comparison with percentage deltas.
- **Privacy-Safe Sharing**: Copy text summary, download rendered 1200×630 PNG result cards, native Web Share API, and optional backend share links — strictly omitting IP addresses and precise client coordinates.

---

## Project Structure

```text
speedly/
├── backend/
│   ├── package.json
│   ├── server.mjs           # LibreSpeed-compatible node + optional share API
│   └── README.md
├── public/
│   └── favicon.svg
├── src/
│   ├── components/          # Brand logo, layout, speedometer, charts, modals
│   ├── config/              # Typed environment configuration
│   ├── hooks/               # Context providers for settings, history, servers, test engine
│   ├── pages/               # Home, Speed Test, Diagnostics, Servers, ISP, History, Compare, Settings, About, Privacy, ShareResult
│   ├── services/            # Speed test engine, IP, DoH DNS, capabilities, servers, storage, sharing
│   ├── types/               # Strict TypeScript domain models
│   └── utils/               # Unit formatting, statistics, Speedly Score, validation
├── .env.example
├── index.html
├── netlify.toml
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Local Development

1. Install frontend dependencies:
   ```bash
   npm install
   ```
2. Start the companion speed-test backend node (`http://localhost:8787`):
   ```bash
   npm run dev:backend
   ```
3. In a second terminal, start the Vite dev server (`http://localhost:5173`):
   ```bash
   npm run dev
   ```
4. Open `http://localhost:5173`. On `localhost`, Speedly automatically registers `http://localhost:8787` as a testable node and health-checks it live.

---

## Environment Variables

Copy `.env.example` to `.env.local` for local overrides, or set these in **Netlify → Site configuration → Environment variables**:

| Variable | Description |
| --- | --- |
| `VITE_DEFAULT_SERVER_URL` | Primary Speedly/LibreSpeed node HTTPS URL (e.g. `https://node-nyc.example.com`) |
| `VITE_DEFAULT_SERVER_NAME` | Display name for the default server |
| `VITE_DEFAULT_SERVER_COUNTRY` | Country label for the default server |
| `VITE_DEFAULT_SERVER_CITY` | City label for the default server |
| `VITE_SPEEDTEST_SERVERS` | JSON array of real server definitions (`id`, `name`, `country`, `countryCode`, `city`, `baseUrl`, optional paths) |
| `VITE_RESULTS_API_URL` | Optional URL of your Speedly Results API for `/api/results` shareable links |
| `VITE_OPERATOR_NAME` | Operator / organization name shown on About & Privacy Policy pages |
| `VITE_CONTACT_EMAIL` | Contact email shown on About & Privacy Policy pages |
| `VITE_CONTACT_URL` | Project or support URL shown on the About page |
| `VITE_PRIVACY_UPDATED` | Effective date displayed on the Privacy Policy page |

> Never store private secrets or credentials in `VITE_*` variables—they are embedded in the public client bundle.

---

## GitHub & Netlify Deployment Workflow

1. **Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial Speedly release"
   git branch -M main
   git remote add origin https://github.com/<your-org>/speedly.git
   git push -u origin main
   ```
2. **Connect Repository to Netlify**:
   - In the Netlify dashboard, choose **Add new site → Import an existing project → GitHub** and select your `speedly` repository.
   - Netlify automatically reads `netlify.toml` (`npm run build` publishing `dist/`, Node 22, SPA `/* -> /index.html 200`, and security/CSP headers).
3. **Configure Environment Variables**:
   - Add your `VITE_SPEEDTEST_SERVERS` / `VITE_DEFAULT_SERVER_URL`, optional `VITE_RESULTS_API_URL`, and operator contact variables in Netlify Site Settings.
4. **Deploy Speed-Test Nodes**:
   - Deploy `backend/server.mjs` (or LibreSpeed) to dedicated compute over HTTPS with response buffering and gzip disabled on `/garbage` (see `backend/README.md`).
5. **Automatic Redeploys**:
   - Every push to your `main` branch automatically triggers a fresh Netlify production build and deployment, and pull requests generate Deploy Previews.

---

## Verification Commands

```bash
npm run typecheck
npm run build
```
