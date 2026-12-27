# Clutterless (`stonewall27-`)

AI-powered room photo organization, spatial geometry analysis, and minimalist vision-rendering studio built with React, Express, Vite, and Gemini.

## Features

- **Hardened Gemini Backend (`server.ts`)**:
  - Room Spatial Analysis (`/api/analyze-room`) and Vision Render Generation (`/api/generate-vision`) with strict MIME/base64 image validation, input sanitization, per-IP/global rate limits, concurrency caps, and optional `API_AUTH_TOKEN` / `ALLOWED_ORIGINS` guards.
  - Health probe endpoint at `/api/health`.
- **Observability, ML & IaC**:
  - OpenTelemetry tracing (`src/telemetry/otel.ts`), TensorFlow/LiteRT scoring (`src/ml/tensorflowEngine.ts`), Web Journeys verification (`journeys/`), and Terraform Cloud Run IaC (`terraform/`).

## Prerequisites

- Node.js 22+
- A Gemini API key (`GEMINI_API_KEY`) for room analysis and vision rendering

## Getting Started

```bash
cp .env.example .env
# Set GEMINI_API_KEY in .env (optionally API_AUTH_TOKEN and ALLOWED_ORIGINS)
npm install
npm run dev
```

For a production-style local run, build the frontend first:

```bash
npm run build
npm start
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start development server (`tsx server.ts`) |
| `npm start` | Serve the production build (`NODE_ENV=production tsx server.ts`) |
| `npm run lint` | Run TypeScript typecheck (`tsc --noEmit`) |
| `npm run build` | Build production frontend bundle (`vite build`) |
| `npm run journeys` | Run automated web journeys & verification suite |

## License

Licensed under the [Apache License 2.0](LICENSE). Copyright 2026 Izzuddin Stonewall Slaton.
