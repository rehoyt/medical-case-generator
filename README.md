# ClinicalCase AI - Synthetic Patient Generator

ClinicalCase AI is a full-stack medical education web application (React + Vite + Express) that generates comprehensive synthetic patient cases—including SDOH, clinical practice guidelines, risk scores, ICD-10/CPT/E&M coding, multi-language output, randomized board-style MCQs, and formatted `.docx` reports.

All AI requests run on the backend server (`server.ts`), so students and visitors can use the published app without needing an API key or account.

## Publishing to Google Cloud Run

### Option 1: Directly from Google AI Studio (Recommended)
1. Open the project in Google AI Studio.
2. Confirm your `GEMINI_API_KEY` is configured in your project secrets.
3. Click **Publish** in AI Studio to deploy the latest build directly to Google Cloud Run.

### Option 2: Deploying from GitHub to Google Cloud Run
1. Open the [Google Cloud Console](https://console.cloud.google.com/run) and select **Cloud Run** → **Create Service** (or **Edit & Deploy New Revision** on an existing service).
2. Choose **Continuously deploy from a repository** and connect this GitHub repository (`main` branch).
3. Build settings (Node.js 20+):
   - **Build command:** `npm run build` (also configured via `gcp-build`)
   - **Start command:** `npm start` (`node server.ts`)
4. Under **Variables & Secrets**, add `GEMINI_API_KEY` with your Gemini API key.
5. Allow unauthenticated invocations if you want students and visitors to access the app without signing in.

## Environment Variables

Configure these on the server (never expose API keys in client-side `VITE_*` variables):

- `GEMINI_API_KEY` (**Required**): Your Gemini API key used by the Express backend.
- `PORT` *(Optional)*: Port for the server (defaults to `3000`; set automatically by Cloud Run).

See `.env.example` for a template.

## Local Development

```bash
npm install
cp .env.example .env
# Add your GEMINI_API_KEY to .env
npm run dev
```

For a production build locally:

```bash
npm run build
NODE_ENV=production npm start
```

