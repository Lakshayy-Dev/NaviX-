<p align="center">
  <img src="./docs/preview.svg" alt="NaviX — Multi-Unit AGV Pathfinding Simulator" width="100%" />
</p>

# NaviX

Interactive multi-unit AGV (Autonomous Guided Vehicle) pathfinding simulator and algorithm benchmark dashboard built with React, TypeScript, Vite, and Tailwind CSS.

## Features

- **Simulator** — Interactive grid (`15×15` to `40×40`) with mouse **and touch/pointer** drawing, binary **Walls**, weighted **Slow Zones (`5×` cost)**, diagonal movement (with corner-cutting prevention), optional **Turn Penalty (`+0.5`)**, **Maze Generators** (*Backtracker*, *Division Rooms*, *Spiral Corridor*, *Random Noise*), **Undo/Redo** history, pause/resume/step playback, and telemetry for **Distance, Cost, Turns, Nodes, and Time**.
- **Fleet View** — Run multiple AGV units **simultaneously on a shared warehouse floor** with priority **wait-in-place collision avoidance** (prevents both cell collisions and head-on edge swaps). Click any unit's Start/Goal button to reposition it right on the map.
- **Units Manager** — Create, switch, rename, recolor, duplicate, reset, delete, **export**, and **import** independent units (each remembers its own map, slow zones, algorithm, speed, weight, turn penalty, and logs in `localStorage`).
- **Comparison & Watch Race** — Live benchmarking across **A\***, **Dijkstra**, **BFS**, **DFS**, and **RRT** (5-trial average) with length, cost, turns, nodes, time, efficiency score, CSV export, and a **4-panel Watch Race** replay.
- **Settings & Presets** — Proportional grid density scaling, synced playback speed presets, inline SVG map previews, local save slots, `.JSON` config **export & import**, and `.PNG` snapshot export.
- **Guides** — Complexity and robotics use-case cards for all five algorithms with an inline SVG RRT expansion schematic.

## Keyboard Shortcuts (Simulator)

| Key | Action |
| --- | --- |
| `Space` | Play / Pause / Resume |
| `S` | Step forward 1 node |
| `R` | Clear path visualization |
| `Ctrl+Z` / `Cmd+Z` | Undo grid edit |
| `Ctrl+Y` / `Ctrl+Shift+Z` | Redo grid edit |

## Algorithms

| Algorithm | Optimal | Weighted Zones & Turn Penalty |
| --- | --- | --- |
| **A\* Search** | Yes (at `W = 1.0`) | Yes |
| **Dijkstra's** | Yes | Yes |
| **BFS** | Fewest hops | Unweighted |
| **DFS** | No | Unweighted |
| **RRT** | No | Benchmarked in Comparison |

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

## License

[MIT](./LICENSE)
