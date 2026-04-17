# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Local development
npm install
npm run dev        # Vite dev server at http://localhost:5173

# Production build
npm run build
npm run preview    # Preview built output locally

# Docker (production-like, port 3000)
docker compose up --build
docker compose down
```

There are no test, lint, or type-check scripts configured.

## Architecture

This is a **single-page React app** with no backend. The entire application lives in two files:

- `src/main.jsx` — React root, mounts `<App />` to `#root`
- `src/App.jsx` — ~1,300-line monolithic component containing all UI, data, and logic

**Persistence:** All user data is stored in `localStorage`:
- `training-checked` — checkbox completion state
- `training-baseline-mile` — user's baseline mile pace (e.g., `"5:30"`)

### Key sub-components (all defined inside App.jsx)

| Component | Role |
|-----------|------|
| `PhaseHeader` | Phase title, dates, legend, instructions |
| `WeekTable` | Calendar grid rendering weeks and workouts |
| `Pill` | Individual workout cell with color-coding and click-to-detail |
| `CheckRow` | Per-workout completion checkbox |
| `DayMileage` | Mileage totals with hover tooltip |
| `ModuleList` | Expandable workout definition cards |

### Core data structures (all in App.jsx)

- **`phase1blocks`, `phase2ablocks`, `phase1bblocks`** — training phase data (weeks → days → workouts)
- **`overviewPhases`** — 9-phase overview (Spring 2026 – June 2027) with metadata
- **`workoutDefs`** — 60+ workout definitions with instructions and paces
- **`legend`** — color coding for 11+ workout categories

### Pace calculation

All workout paces are derived dynamically from the user's baseline mile pace. The system converts the baseline (e.g., `"5:30"`) into segments using Rubio's methodology and scales recovery, tempo, 1500m, 800m, and other paces accordingly. This recalculates whenever the user updates their baseline in the UI.

### Current week highlighting

`WEEK1_START` is hardcoded as March 23, 2026. The app computes the current week offset from this date using `new Date()` to highlight the active week.

### View routing

There is no router. The current view is tracked in `useState` and switched via conditional rendering. Views: `overview`, `p0`, `p1a`, `p1b`, `p1c`, `p1d`, `p2a`, `p2b`, `p2c`, `p2d`.

## Stack

- React 18 (functional components, hooks)
- Vite 5 (build tool)
- Plain JavaScript (no TypeScript)
- nginx (serves static build in Docker)
- No external UI libraries or state management
