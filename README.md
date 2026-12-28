# NaviX

Interactive AGV (Autonomous Guided Vehicle) pathfinding simulator and algorithm benchmark dashboard built with React, TypeScript, Vite, and Tailwind CSS.

## Features

- **Simulator** — Interactive grid editor (`15×15` to `40×40`) with wall/erase drawing, repositionable start & goal nodes, diagonal movement toggle (with corner-cutting prevention), A\* heuristic weight control, playback speed slider (`1x`–`100x`), pause/resume, single-step forward, live telemetry, and a scrollable system log.
- **Comparison** — Live benchmarking across **A\***, **Dijkstra**, **BFS**, **DFS**, and **RRT** (5-trial average) with composite efficiency scoring, charts, and CSV export.
- **Settings & Presets** — Proportional grid density scaling, synced playback speed presets, inline SVG topology previews (`Warehouse Layout`, `Factory Floor`, `Office Maze`, `Open Field`), browser `localStorage` save slots, and `.JSON` / `.PNG` export.
- **Guides** — Complexity and robotics application reference cards for all five algorithms, including an RRT expansion schematic.

## Algorithms

| Algorithm | Optimal | Notes |
| --- | --- | --- |
| **A\* Search** | Yes (at `W = 1.0`) | Octile/Manhattan heuristic-guided search |
| **Dijkstra's** | Yes | Cost-based shortest path with diagonal costs |
| **BFS** | Fewest hops | Unweighted breadth-first explorer |
| **DFS** | No | Deep exploration with no shortest-path guarantee |
| **RRT** | No | Sampling-based randomized tree planner (benchmarked in Comparison) |

## Run Locally

**Prerequisites:** Node.js 18+

```bash
npm install
npm run dev
```

Open http://localhost:3000 in your browser.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on port `3000` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript check (`tsc --noEmit`) |

## Deploy to Vercel

No environment variables are required—NaviX runs completely client-side.

1. Push this repository to GitHub.
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Keep the auto-detected **Vite** preset (`npm run build` → `dist`) and click **Deploy**.
