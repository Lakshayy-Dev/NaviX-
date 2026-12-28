import { MazeType } from '../types';

const coordKey = (r: number, c: number) => `${r},${c}`;

const isProtected = (
  r: number,
  c: number,
  start: [number, number],
  goal: [number, number]
): boolean => (r === start[0] && c === start[1]) || (r === goal[0] && c === goal[1]);

const stripEndpoints = (
  walls: [number, number][],
  start: [number, number],
  goal: [number, number]
): [number, number][] => {
  const seen = new Set<string>();
  const out: [number, number][] = [];
  for (const [r, c] of walls) {
    if (isProtected(r, c, start, goal)) continue;
    const k = coordKey(r, c);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push([r, c]);
  }
  return out;
};

export const generateMaze = (
  type: MazeType,
  density: number,
  start: [number, number],
  goal: [number, number]
): [number, number][] => {
  if (type === 'random') {
    const walls: [number, number][] = [];
    for (let r = 0; r < density; r++) {
      for (let c = 0; c < density; c++) {
        if (!isProtected(r, c, start, goal) && Math.random() < 0.28) {
          walls.push([r, c]);
        }
      }
    }
    return walls;
  }

  if (type === 'backtracker') {
    // True corridor maze via iterative randomized DFS on odd coordinates
    const grid = Array.from({ length: density }, () => Array(density).fill(true));
    const clampOdd = (v: number) => {
      const clamped = Math.max(1, Math.min(density - 2, v));
      return clamped % 2 === 1 ? clamped : clamped - 1 >= 1 ? clamped - 1 : clamped + 1;
    };

    const startR = clampOdd(start[0]);
    const startC = clampOdd(start[1]);
    grid[startR][startC] = false;
    const stack: [number, number][] = [[startR, startC]];
    const dirs: [number, number][] = [
      [-2, 0],
      [2, 0],
      [0, -2],
      [0, 2],
    ];

    while (stack.length > 0) {
      const [cr, cc] = stack[stack.length - 1];
      const candidates = dirs
        .map(([dr, dc]) => [cr + dr, cc + dc, dr / 2, dc / 2] as [number, number, number, number])
        .filter(([nr, nc]) => nr > 0 && nr < density - 1 && nc > 0 && nc < density - 1 && grid[nr][nc]);

      if (candidates.length === 0) {
        stack.pop();
        continue;
      }

      const [nr, nc, wr, wc] = candidates[Math.floor(Math.random() * candidates.length)];
      grid[cr + wr][cc + wc] = false;
      grid[nr][nc] = false;
      stack.push([nr, nc]);
    }

    // Clear 1-step halo around start/goal so they are always reachable
    for (const [er, ec] of [start, goal]) {
      grid[er][ec] = false;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nr = er + dr;
        const nc = ec + dc;
        if (nr >= 0 && nr < density && nc >= 0 && nc < density) {
          grid[nr][nc] = false;
        }
      }
    }

    const walls: [number, number][] = [];
    for (let r = 0; r < density; r++) {
      for (let c = 0; c < density; c++) {
        if (grid[r][c]) walls.push([r, c]);
      }
    }
    return stripEndpoints(walls, start, goal);
  }

  if (type === 'division') {
    // Recursive division creating warehouse rooms with doorways
    const wallSet = new Set<string>();
    const addWall = (r: number, c: number) => {
      if (r >= 0 && r < density && c >= 0 && c < density && !isProtected(r, c, start, goal)) {
        wallSet.add(coordKey(r, c));
      }
    };

    // Outer perimeter (keep corners open if start/goal sit on border)
    for (let i = 0; i < density; i++) {
      addWall(0, i);
      addWall(density - 1, i);
      addWall(i, 0);
      addWall(i, density - 1);
    }

    const divide = (rStart: number, cStart: number, height: number, width: number) => {
      if (height < 4 || width < 4) return;
      const horizontal = height > width ? true : width > height ? false : Math.random() < 0.5;

      if (horizontal) {
        const possibleRows: number[] = [];
        for (let r = rStart + 2; r <= rStart + height - 3; r++) {
          if (r % 2 === 0) possibleRows.push(r);
        }
        if (possibleRows.length === 0) return;
        const wallR = possibleRows[Math.floor(Math.random() * possibleRows.length)];
        const gapC = cStart + Math.floor(Math.random() * width);

        for (let c = cStart; c < cStart + width; c++) {
          if (c !== gapC) addWall(wallR, c);
        }

        divide(rStart, cStart, wallR - rStart, width);
        divide(wallR + 1, cStart, rStart + height - wallR - 1, width);
      } else {
        const possibleCols: number[] = [];
        for (let c = cStart + 2; c <= cStart + width - 3; c++) {
          if (c % 2 === 0) possibleCols.push(c);
        }
        if (possibleCols.length === 0) return;
        const wallC = possibleCols[Math.floor(Math.random() * possibleCols.length)];
        const gapR = rStart + Math.floor(Math.random() * height);

        for (let r = rStart; r < rStart + height; r++) {
          if (r !== gapR) addWall(r, wallC);
        }

        divide(rStart, cStart, height, wallC - cStart);
        divide(rStart, wallC + 1, height, cStart + width - wallC - 1);
      }
    };

    divide(1, 1, density - 2, density - 2);

    // Ensure doorway clearance around endpoints
    for (const [er, ec] of [start, goal]) {
      for (const [dr, dc] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) {
        wallSet.delete(coordKey(er + dr, ec + dc));
      }
    }

    return Array.from(wallSet).map((k) => {
      const [r, c] = k.split(',').map(Number);
      return [r, c] as [number, number];
    });
  }

  // Spiral corridor
  const walls: [number, number][] = [];
  let top = 1;
  let bottom = density - 2;
  let left = 1;
  let right = density - 2;

  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) walls.push([top, c]);
    top += 2;
    if (top > bottom) break;
    for (let r = top - 1; r <= bottom; r++) walls.push([r, right]);
    right -= 2;
    if (left > right) break;
    for (let c = right + 1; c >= left; c--) walls.push([bottom, c]);
    bottom -= 2;
    if (top > bottom) break;
    for (let r = bottom + 1; r >= top + 1; r--) walls.push([r, left]);
    left += 2;
  }

  return stripEndpoints(walls, start, goal);
};
