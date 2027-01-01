<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/header/glow.svg?title=GymZo&subtitle=Offline-first+mobile+workout+tracker+PWA&logo=react&accent=C8F135&mode=dark" />
    <img alt="GymZo — Offline-first mobile workout tracker PWA" src="https://shieldcn.dev/header/glow.svg?title=GymZo&subtitle=Offline-first+mobile+workout+tracker+PWA&logo=react&accent=6BA800&mode=light" />
  </picture>
</p>

<p align="center">
  <a href="https://rezasalimi01.github.io/Gymzo/">
    <img alt="Live Demo" src="https://shieldcn.dev/badge/demo-live-C8F135.svg?variant=branded&logo=githubpages" />
  </a>
  <a href="https://github.com/rezasalimi01/Gymzo/actions/workflows/deploy.yml">
    <img alt="CI status" src="https://shieldcn.dev/github/ci/rezasalimi01/Gymzo.svg?workflow=deploy.yml&branch=main&variant=secondary" />
  </a>
  <a href="https://github.com/rezasalimi01/Gymzo/stargazers">
    <img alt="GitHub stars" src="https://shieldcn.dev/github/stars/rezasalimi01/Gymzo.svg?variant=secondary" />
  </a>
  <a href="https://github.com/rezasalimi01/Gymzo/commits/main">
    <img alt="Last commit" src="https://shieldcn.dev/github/last-commit/rezasalimi01/Gymzo.svg?variant=secondary" />
  </a>
</p>

**GymZo** is a mobile-first, RTL-native, offline-first **Progressive Web App (PWA)** for tracking structured gym routines right from your phone. Built with React 19, Vite, TypeScript, Tailwind CSS v4, Framer Motion, and [Kashi](https://github.com/Sepantapouya/Kashi), it keeps your personal profile, workout history, and uploaded exercise videos completely private inside your browser.

---

## Live Demo

**[rezasalimi01.github.io/Gymzo](https://rezasalimi01.github.io/Gymzo/)**

On iPhone, open the link in **Safari**, tap **Share**, and choose **Add to Home Screen** for a full-screen standalone experience with better offline storage persistence.

---

## Features

- **Mobile-first Gym Mode & responsive desktop layout:** Thumb-friendly floating pill navigation on mobile with a quick-launch center button, plus a sleek glass sidebar on desktop (`lg+`), with zero horizontal overflow at `360px–390px`.
- **Obsidian Dark & Frosted Light glass themes:** Dark mode by default with a smooth animated toggle to Light mode. The accent color (default electric lime `#C8F135`) is customizable in Settings with automatic WCAG contrast adjustment (`--accent-text` for readable text/icons on light surfaces, `--on-accent` for filled buttons).
- **Offline video storage & custom HTML5 player:** Upload short `MP4` / `WebM` clips directly from your device into `IndexedDB`. Play them completely offline with `±5s` / `±10s` seek, playback speed (`0.5×`–`2×`), auto-loop, fullscreen, and live coaching / knee-safety cues beneath the player. Original online links (YouTube, Aparat, Instagram, articles) remain available as fallbacks.
- **Persistent rest & timed-exercise timers:** A floating glass timer pill stays alive across route changes and video playback, with `±15s` controls, pause/resume, optional soft audio chime, and haptic feedback. Timed exercises automatically start a dedicated countdown when enabled in Settings.
- **Weekly repeating schedule:** Map each weekday (Saturday through Friday) to any training day or full rest day.
- **Persian (Jalali) calendar & weight tracking:** Powered by `@kashi-ui/persian` and Kashi's accessible `<Calendar>` component with official Iranian holidays, session logs, body-weight history, and automatic BMI calculation.
- **Standardized JSON backup & restore:** Export and import structured app data (profile, settings, schedule, program, weight log, and workout sessions) using timestamped files (`gymzo-backup-YYYY-MM-DD_HH-mm.json`). Local video blobs stay on-device and are never bundled into JSON backups.
- **Zero-flash typography:** Bundled `Dana` font (`Regular`, `Medium`, `Bold`) with OpenType Persian (`ss02`), tabular (`ss03`), and Latin numeral opt-out (`.num-en`) utilities.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 6, React Router (`HashRouter`) |
| Styling | Tailwind CSS v4, custom CSS tokens, glassmorphism |
| Motion | Framer Motion (respects `prefers-reduced-motion`) |
| Persian UI & Dates | `@kashi-ui/persian`, `@kashi-ui/react`, `@kashi-ui/css` |
| Offline Storage | `IndexedDB` (video blobs & state) + `localStorage` fast boot snapshot |
| PWA | `vite-plugin-pwa` (Workbox precaching, standalone manifest, iOS icons) |
| Deployment | GitHub Actions → GitHub Pages |

---

## Project Structure

```text
.
├── .agents/rules/          # Project rules (design, RTL/iOS/PWA, data/Kashi)
├── .github/workflows/      # GitHub Pages automated deployment workflow
├── public/                 # SVG favicon and supersampled PWA/iOS PNG icons
├── src/
│   ├── assets/fonts/       # Bundled Dana WOFF2 fonts
│   ├── components/         # Glass UI primitives, VideoPlayerSheet, Onboarding, Calendar
│   ├── context/            # App state, persistent timers, video actions & toasts
│   ├── data/               # Default 7-day structured workout program
│   ├── lib/                # Storage adapter, theme contrast, Jalali & video helpers
│   ├── pages/              # Home, Workout, Schedule, History, Settings
│   └── types/              # Flat, JSON-friendly domain types
├── AGENTS.md               # Repository guide for developers and coding agents
└── vite.config.ts          # Vite + PWA + dynamic base path config
```

---

## Getting Started

```bash
# Install dependencies
npm install

# Start local dev server (binds to local network for mobile testing)
npm run dev

# Type-check and build production PWA bundle
npm run build

# Preview production build locally
npm run preview
```

---

## Storage & Privacy

- All user data (name, age, height, weight, workout logs, and uploaded exercise videos) is stored **exclusively inside the local browser** on your device (`IndexedDB` + lightweight `localStorage` snapshot). Nothing is uploaded to GitHub or any third-party server.
- Browser storage is per-device and does not automatically sync across phones or computers.
- On **iOS Safari**, installing GymZo via **Add to Home Screen** significantly improves persistence compared to keeping it in a regular browser tab.
- The storage layer is isolated inside `src/lib/storage.ts` so a future backend (such as a lightweight `PHP 8 + MariaDB` REST API on shared cPanel hosting) can be connected without rewriting UI components.

---

## Deployment (GitHub Pages)

1. Push to the `main` branch.
2. In repository **Settings → Pages**, set **Source** to **GitHub Actions**.
3. The workflow in `.github/workflows/deploy.yml` builds with `VITE_BASE=/Gymzo/` and deploys `./dist` automatically.

---

## Roadmap

- In-app workout & exercise editor (add, reorder, edit exercises and custom programs)
- Automatic warm-up weight calculator (`50%` / `70%` / `85%`) based on logged working weights
- Progressive overload & volume trend charts
- Optional cloud sync adapter (`PHP 8 + MariaDB` API) for multi-device usage
