# Meld - Architecture & Production Guidelines

This document outlines the software architecture, design systems, performance optimizations, and security policies governing the Meld streaming client.

---

## 1. System Architecture

Meld is built as a single-page React application powered by Vite, Zustand, and TanStack Query.

```mermaid
graph TD
    UI[React Components / Pages] --> |Actions / Selectors| Store[Zustand Store - usePlayerStore]
    UI --> |Data Queries| Cache[TanStack React Query Cache]
    Store --> |Audio Element| Audio[Native Audio Coordinator]
    Cache --> |Axios Requests| API[Saavn REST API]
```

### State Management Strategy
- **Zustand (`src/store/usePlayerStore.js`)**: Coordinates music playback state (active song, queue, loop/shuffle parameters).
  - *Performance Guideline*: Always select properties individually (e.g., `usePlayerStore(state => state.activeSong)`) to isolate components from frequent playback progress ticks.
- **TanStack Query (`src/main.jsx` client)**: Manages asynchronous caching for search catalog and regional pages.
  - Default stale time is one minute. Radio queries use five minutes and curated mixes ten minutes.
- **Local personalization**: `src/store/listening.js` keeps 500 recent sessions independently of the 100 distinct recent tracks. `src/utils/radio.js` ranks provider results for Home, Discover and autoplay. A skip is Next before 20 tracked seconds.
- **Audio**: `src/components/Player.jsx` coordinates HTML audio and the YouTube iframe. Equalization uses Web Audio for compatible streams; crossfade overlaps a preloaded direct stream. Neither effect processes iframe audio.

---

## 2. Directory Structure

The codebase is organized into high-cohesion, decoupled modules:

```text
├── .github/workflows/   # CI/CD pipelines (tests, compilation and lint checks)
├── public/              # Static PWA assets (local maskable icons)
├── src/
│   ├── api/             # REST client integrations (Saavn endpoints)
│   ├── components/      # Reusable visual components (TrackRows, Mixes, Sheet)
│   │   └── player/      # Playback layout parts (MiniPlayer, DesktopPlayerBar)
│   ├── hooks/           # custom React Hooks (useDocumentTitle, useRadio)
│   ├── pages/           # Route-level views (Home, Playlists, Settings)
│   ├── store/           # Global state micro-stores (Zustand)
│   ├── utils/           # Clamped math, sanitizations, and secure logging helpers
│   ├── App.jsx          # Route declarations & global backdrops
│   ├── main.jsx         # App startup entry point & core ErrorBoundary
│   └── index.css        # Global CSS design tokens
```

---

## 3. Design System & Theming

The application themes are permanently set to a premium glassmorphic dark mode layout:
- **Unified Color Fields**: Global glowing nodes (`.ambient-glow-1`, `.ambient-glow-2`) are placed behind floating elements, ensuring visual depth across views.

---

## 4. Security Policy & Audits

We maintain strict security guardrails across the platform:
- **Content-Security-Policy (CSP)**: Placed inside `vercel.json` headers to deny clickjacking (`X-Frame-Options: DENY`) and restrict script execution, font references, API domains, and media source streams to verified JioSaavn CDN domains.
- **Data Validation & Sanitization**: 
  - Text fields from API responses are clamped to a max length of `180` characters.
  - Special strings are HTML-decoded and stripped of potential injection markers.
- **Token Shielding Logger**: console messages go through `src/utils/logger.js`, which strips API keys/JWTs and hides debug details in production builds.

---

## 5. CI/CD & Deployment

A GitHub Actions pipeline (`.github/workflows/deploy.yml`) runs on main branch pushes and pull requests:
1. **Checkout & Cache setup**: Checks out code and mounts node modules from cache.
2. **ESLint audit**: Executes code validation with zero warnings allowed.
3. **Production build compilation**: Audits Vite bundle outputs.
