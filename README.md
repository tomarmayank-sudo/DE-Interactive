<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Lakehouse to Scale — Interactive Data Engineering Learning App

A fully interactive, animated data engineering learning application built with React, Vite, and Tailwind CSS. Features isometric SVG animations with flowing data packets, click-to-inspect components, code examples, practice drills, and AI-powered explanations via Gemini 3.5 Flash Lite.

## 🚀 Features

- **Interactive isometric diagrams** — animated data packets flowing through Spark, Delta Lake, Unity Catalog architectures
- **Click-to-inspect any component** — definitions, descriptions, specs, cost, code examples, alternatives, practice drills
- **AI Explain & AI Chat** — Gemini 3.5 Flash Lite powered explanations and code generation
- **Practice labs** — incident diagnosis, spot-the-bottleneck, and math capacity calculators
- **System design blueprints** — 5-stage logarithmic scale architectures across domains
- **Cheatsheets** — quick reference tables and decision matrices with deep links to lessons
- **Progress tracking** — saved in browser localStorage

## 🛠️ Tech Stack

- React 19 + TypeScript
- Vite 8
- Tailwind CSS 4
- Lucide React (icons)
- Gemini 3.5 Flash Lite (AI)
- No backend / no database (100% frontend)

## 📦 Run Locally

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Copy environment variables
cp .env.example .env.local
# Then edit .env.local and add your VITE_GEMINI_API_KEY

# 3. Start dev server
npm run dev
# App runs on http://localhost:3000
```

## 🌐 Deploy to Vercel

### Option 1: Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel
```

### Option 2: GitHub Integration

1. Push your code to a GitHub repository
2. Go to [Vercel Dashboard](https://vercel.com/dashboard)
3. Click "Add New Project" and import your repo
4. Configure the following settings:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install --legacy-peer-deps`
5. Add Environment Variables in Project Settings → Environment Variables:
   - `VITE_GEMINI_API_KEY` = your Gemini API key (from Google AI Studio)
6. Click Deploy

### Environment Variables Required

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_GEMINI_API_KEY` | Yes | Gemini API key from [Google AI Studio](https://aistudio.google.com/) |

> ⚠️ **Security Note:** `VITE_GEMINI_API_KEY` is exposed to the browser because the app calls Gemini directly from the frontend. Rotate this key regularly in Vercel if you suspect exposure.

## 📜 Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server (port 3000) |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Preview production build locally |
| `npm run lint` | TypeScript type check |

## 🏗️ Project Structure

```
src/
├── components/       # React components (IsometricCanvas, NodeInspector, etc.)
├── data/             # Lesson data, blueprints, drills, cheatsheets
├── lib/gemini.ts     # Gemini AI client
├── types/schema.ts   # TypeScript type definitions
├── hooks/useProgress.ts  # localStorage progress hook
└── App.tsx           # Main application
```

## 🔒 Security

- Zero known npm vulnerabilities (`npm audit` clean)
- No XSS vectors (no `dangerouslySetInnerHTML`, `eval`, or `innerHTML`)
- API key is client-exposed by design (frontend-only app); rotate regularly
- localStorage stores only non-sensitive progress data
- Security headers configured via `vercel.json` (CSP, X-Frame-Options, etc.)

## 📄 License

Apache-2.0
