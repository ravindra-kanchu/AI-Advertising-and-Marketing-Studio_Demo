# AI Advertising and Marketing Studio

An interactive, school-safe full-stack educational web application that teaches students how AI assistants work together to build a digital advertising campaign—combining prompt coaching, poster design, marketing copywriting, spoken voiceovers, and short promotional videos.

---

## 1. What the Project Does

Students explore four structured learning sections:

1. **How It Works** — Explains the advertising campaign journey using a fictional school-bag brand (*SunnyGear*) and an interactive 6-step visual workflow.
2. **AI Behind the Scenes** — Breaks down the five studio capabilities (**AI Artist**, **Story Creator**, **AI Video Studio**, **Prompt Master**, and **AI Voice Studio**), showing their exact inputs, outputs, and real examples.
3. **Interactive AI Lab** — A guided 8-step studio (**Steps A–H**) where students pick a fictional product, refine their prompt, generate a poster, write marketing copy, synthesize a voiceover, assemble an MP4 promo video with FFmpeg, and preview/download their finished campaign.
4. **Real-World Applications** — Shows how agencies, retailers, educators, local shops, and creators use these tools, ending with a student learning recap.

---

## 2. Architecture Diagram

```mermaid
flowchart LR
  Student["Student Browser (React + Vite)"] -->|HTTP JSON / Media| Server["Express API Server (Port 3000)"]
  Server --> Safety["Child-Safety & Zod Validation"]
  Safety --> Studio["StudioService Orchestrator"]
  Studio --> Text["TextProvider (Demo / Gemini)"]
  Studio --> Image["ImageProvider (Demo FFmpeg Poster / Gemini)"]
  Studio --> TTS["TTSProvider (Demo FFmpeg Flite / Gemini TTS)"]
  Studio --> Video["VideoService (FFmpeg MP4 Composer)"]
  Studio --> Storage["LocalMediaStorage + SQLite (genrated_temp/)"]
```

---

## 3. Frontend and Backend Responsibilities

- **Frontend (`src/`)**: React 19 + TypeScript + Tailwind CSS v4 + React Router. Renders the 4 learning sections, campaign progress bar, editable text/prompt panels, HTML audio/video players, and download controls. Never stores API keys or runs AI SDKs in the browser.
- **Backend (`server/` + `server.ts`)**: Express server running on port `3000` (with Vite middleware in development and static `dist/` serving in production). Enforces child-safe validation, rate limiting, provider adapters (`Demo*` and `Gemini*`), FFmpeg video/poster synthesis, SQLite persistence (`node:sqlite`), and path-traversal-safe asset serving.

---

## 4. Folder Structure

```text
.
├── server.ts                        # Full-stack Express + Vite entry point
├── server/
│   ├── app.ts                       # API routes, CORS, rate limiting, asset serving
│   ├── core/
│   │   ├── config.ts                # Environment config loader
│   │   ├── geminiClient.ts          # Shared server-side @google/genai clients
│   │   └── logger.ts                # Structured server logger
│   ├── data/
│   │   └── products.ts              # 6 fictional sample products & local image paths
│   ├── providers/
│   │   ├── base.ts                  # TextProvider, ImageProvider, TTSProvider interfaces
│   │   ├── textProvider.ts          # DemoTextProvider & GeminiTextProvider
│   │   ├── imageProvider.ts         # DemoImageProvider & GeminiImageProvider
│   │   └── ttsProvider.ts           # DemoTTSProvider (flite) & GeminiTTSProvider
│   ├── schemas/
│   │   └── apiSchemas.ts            # Zod request validation schemas
│   ├── services/
│   │   ├── studioService.ts         # Provider orchestration & health diagnostics
│   │   └── videoService.ts          # FFmpeg MP4 composer
│   ├── storage/
│   │   ├── base.ts                  # MediaStorage abstraction
│   │   └── localStorage.ts          # Local disk + SQLite asset/campaign registry
│   ├── utils/
│   │   └── safety.ts                # PII & child-safety content checks
│   └── tests/
│       └── api.test.ts              # Automated backend integration tests
├── src/
│   ├── assets/images/               # Local product studio photography
│   ├── components/
│   │   ├── common/SafeImage.tsx
│   │   └── layout/StudioLayout.tsx
│   ├── features/lab/
│   │   ├── CampaignPreviewPanel.tsx
│   │   └── CampaignProgressBar.tsx
│   ├── pages/
│   │   ├── HowItWorksPage.tsx
│   │   ├── AIBehindScenesPage.tsx
│   │   ├── InteractiveLabPage.tsx
│   │   └── RealWorldApplicationsPage.tsx
│   ├── services/api.ts
│   ├── types/studio.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── package.json
└── README.md
```

---

## 5. Prerequisites

- **Node.js 22+** (includes `node:sqlite` and native TypeScript support)
- **npm**
- **FFmpeg** (with `libx264`, `libfreetype`, and optionally `libflite` for Demo Mode speech synthesis)

---

## 6. Installing Dependencies (Windows PowerShell)

```powershell
# 1. Install Node dependencies (frontend + backend)
npm install

# 2. Optional: check that FFmpeg is installed and on your PATH
ffmpeg -version
```

*(Note: Because this project runs a unified Node.js + Express + Vite backend on port 3000, no separate Python virtual environment is required. If you ever run a separate Python/FastAPI service in the future, you would create one with `python -m venv .venv` and `.\.venv\Scripts\Activate.ps1`.)*

---

## 7. Configuring `.env` (Windows PowerShell)

```powershell
Copy-Item .env.example .env
```

Open `.env` and paste your Gemini API key:

```env
GEMINI_API_KEY="your-gemini-api-key"
```

That is the **only value you need to enter**. When `GEMINI_API_KEY` is present in `.env`, the studio automatically uses Gemini for **Prompt Master**, **Story Creator**, **AI Artist**, and **AI Voice Studio** (and automatically falls back to open-source local engines if LLM tokens/quota are unavailable), while using open-source **FFmpeg** locally for video assembly and **local storage** (`genrated_temp/` + SQLite `genrated_temp/studio.db` + browser `localStorage`) for all files and campaigns. Leave `GEMINI_API_KEY` unchanged if you want to run in local Demo Mode with zero API keys. Never commit `.env` to Git.

---

## 8. Running the Application (Windows PowerShell)

### Option A: Single Full-Stack Server (Recommended)

```powershell
# Runs Express API (/api/*) + Vite React frontend together on http://localhost:3000
npm run dev
```

### Option B: Running Frontend and Backend Checks / Separate Preview

```powershell
# Terminal 1 — Run backend tests
npm test

# Terminal 2 — Type-check & production build
npm run lint
npm run build
npm start
```

---

## 9. Testing API Endpoints

With the server running on `http://localhost:3000`:

```powershell
# Health check
Invoke-RestMethod http://localhost:3000/api/health

# Prompt Master
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/prompts/improve `
  -ContentType "application/json" `
  -Body '{"originalPrompt":"Make a bright school bag ad","productName":"RocketPack School Bag","audience":"Primary School Students (Ages 7-10)","style":"colourful"}'
```

---

## 10. How Demo Mode Works (Open-Source Local Fallback)

When no `GEMINI_API_KEY` is set (or `DEMO_MODE=true` is set):
- **Prompt Master** uses a deterministic prompt-coaching helper that keeps the student's product and idea intact while adding audience, background, lighting, and mood suggestions.
- **Story Creator** generates structured sample headlines, slogans, captions, descriptions, and 10–15 second scripts.
- **AI Artist** uses open-source **FFmpeg** + local product artwork to render a styled sample poster PNG labeled `"OPEN-SOURCE POSTER STUDIO"`.
- **AI Voice Studio** uses open-source **FFmpeg `flite`** to synthesize real playable WAV speech locally, clearly labeled `"Sample Output · Demo Mode"`.
- **AI Video Studio** uses open-source **FFmpeg** to assemble a real 10–15 second MP4 video with smooth zoom motion, headline/caption overlays, and voiceover audio.

---

## 11. How Gemini AI & Open-Source Tools Work Together

When you paste `GEMINI_API_KEY` into `.env`:
- **Prompt Master** & **Story Creator** → `gemini-4-hydrogen`
- **AI Voice Studio** → `gemini-3.8-flash-lite-tts` (`v1beta` audio WAV output)
- **AI Artist** → `gemini-3.1-flash-lite-image` (automatically falls back to open-source FFmpeg poster composer if tokens/quota are unavailable)
- **AI Video Studio** → Open-source **FFmpeg** locally on your machine
- **Storage & Persistence** → Local disk (`genrated_temp/images`, `genrated_temp/audio`, `genrated_temp/videos`), local SQLite (`genrated_temp/studio.db`), and browser `localStorage` draft auto-save

---

## 12. How FFmpeg Is Used

FFmpeg powers two features on the backend:
1. **Open-Source Poster Composer (`DemoImageProvider`)**: Composites the product image onto a styled canvas with headline and footer banners.
2. **AI Video Studio (`VideoService`)**: Applies `scale`, `pad`, `zoompan`, `drawbox`, and `drawtext` filters to turn a poster + headline + caption + optional WAV voiceover into an `H.264` + `AAC` `.mp4` file (`1280x720`).

If FFmpeg is missing (`FFMPEG_PATH` invalid), `/api/videos/create` returns HTTP `503` with a clear setup message while Steps A–F continue working normally.

---

## 13. Common Errors & Troubleshooting

- **`FFmpeg was not found`**: Install FFmpeg (`winget install Gyan.FFmpeg` on Windows) and restart your terminal or set `FFMPEG_PATH` in `.env`.
- **`GEMINI_API_KEY is missing`**: Paste your key into `.env`, or leave it out to run in local Demo Mode.
- **`Port 3000 already in use`**: Set `PORT="3001"` in `.env`.

---

## 14. Local-Only Storage Notes

- All generated posters, WAV voiceovers, MP4 videos, and `studio.db` (SQLite) are saved locally inside `genrated_temp/`.
- In-progress drafts in the Interactive AI Lab also auto-save to browser `localStorage`, and saved snapshots can be reloaded directly from the studio bar.

