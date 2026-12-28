import { PresetConfig } from '../types';

export const BASE_GRID_DENSITY = 30;

export const scaleTopologyToDensity = (
  walls: [number, number][],
  start: [number, number],
  goal: [number, number],
  fromDensity: number,
  toDensity: number,
  weights: [number, number][] = []
): {
  walls: [number, number][];
  weights: [number, number][];
  start: [number, number];
  goal: [number, number];
} => {
  const clamp = (v: number) => Math.max(0, Math.min(toDensity - 1, v));
  const scale = (v: number) =>
    fromDensity <= 1 ? 0 : clamp(Math.round((v / (fromDensity - 1)) * (toDensity - 1)));

  const nextStart: [number, number] = [scale(start[0]), scale(start[1])];
  let nextGoal: [number, number] = [scale(goal[0]), scale(goal[1])];

  if (nextStart[0] === nextGoal[0] && nextStart[1] === nextGoal[1]) {
    nextGoal = [
      nextStart[0] === toDensity - 1 ? toDensity - 2 : nextStart[0] + 1,
      nextStart[1] === toDensity - 1 ? toDensity - 2 : nextStart[1] + 1,
    ];
  }

  const startKey = `${nextStart[0]},${nextStart[1]}`;
  const goalKey = `${nextGoal[0]},${nextGoal[1]}`;
  const wallSet = new Set<string>();
  const nextWalls: [number, number][] = [];

  for (const [r, c] of walls) {
    const sr = scale(r);
    const sc = scale(c);
    const k = `${sr},${sc}`;
    if (k === startKey || k === goalKey || wallSet.has(k)) continue;
    wallSet.add(k);
    nextWalls.push([sr, sc]);
  }

  const weightSet = new Set<string>();
  const nextWeights: [number, number][] = [];

  for (const [r, c] of weights) {
    const sr = scale(r);
    const sc = scale(c);
    const k = `${sr},${sc}`;
    if (k === startKey || k === goalKey || wallSet.has(k) || weightSet.has(k)) continue;
    weightSet.add(k);
    nextWeights.push([sr, sc]);
  }

  return { walls: nextWalls, weights: nextWeights, start: nextStart, goal: nextGoal };
};

export const DEFAULT_PRESETS: PresetConfig[] = [
  {
    id: 'warehouse',
    name: 'Warehouse Layout',
    description: 'Dense racking structure with aisles. Ideal for AGV pathfinding tests.',
    imageAlt: 'High-tech robotic warehouse shelving',
    start: [5, 5],
    goal: [25, 25],
    isActive: true,
    walls: [
      ...Array.from({ length: 18 }, (_, i) => [i + 6, 8] as [number, number]),
      ...Array.from({ length: 18 }, (_, i) => [i + 6, 12] as [number, number]),
      ...Array.from({ length: 18 }, (_, i) => [i + 6, 18] as [number, number]),
      ...Array.from({ length: 18 }, (_, i) => [i + 6, 22] as [number, number]),
    ],
    weights: [],
  },
  {
    id: 'factory',
    name: 'Factory Floor',
    description: 'Machinery clusters plus a central congestion slow-zone (cost 5×) to test weighted routing.',
    imageAlt: 'Blueprint factory floor schematic',
    start: [4, 4],
    goal: [24, 24],
    walls: [
      [8, 8], [8, 9], [9, 8], [9, 9],
      [8, 20], [8, 21], [9, 20], [9, 21],
      [18, 8], [18, 9], [19, 8], [19, 9],
      [18, 20], [18, 21], [19, 20], [19, 21],
      [14, 5], [14, 6], [14, 7], [14, 8], [14, 9], [14, 10], [14, 11],
      [14, 17], [14, 18], [14, 19], [14, 20], [14, 21], [14, 22], [14, 23],
    ],
    weights: [
      // Central traffic/slow zone in the main gap
      ...Array.from({ length: 3 }, (_, dr) =>
        Array.from({ length: 5 }, (_, dc) => [13 + dr, 12 + dc] as [number, number])
      ).flat(),
    ],
  },
  {
    id: 'office',
    name: 'Office Maze',
    description: 'Complex, tight navigation corridors. High frequency of turns and blind corners.',
    imageAlt: 'Abstract neon maze schematic',
    start: [2, 2],
    goal: [27, 27],
    walls: [
      ...Array.from({ length: 20 }, (_, i) => [15, i + 5] as [number, number]),
      ...Array.from({ length: 20 }, (_, i) => [i + 5, 15] as [number, number]),
      [5, 5], [5, 6], [5, 7], [6, 5], [7, 5],
      [5, 23], [5, 24], [5, 25], [6, 25], [7, 25],
      [23, 5], [24, 5], [25, 5], [25, 6], [25, 7],
      [25, 23], [25, 24], [25, 25], [24, 25], [23, 25],
    ],
    weights: [],
  },
  {
    id: 'open_field',
    name: 'Open Field',
    description: 'Zero obstacles. Maximum perimeter boundary. Used for max-velocity calibration.',
    imageAlt: 'Open grid pattern',
    start: [5, 5],
    goal: [25, 25],
    walls: [],
    weights: [],
  },
];
