import { GridCell, AlgorithmType } from '../types';

export const TERRAIN_WEIGHT_COST = 5;
export const TURN_PENALTY_COST = 0.5;

export interface PathfindingResult {
  visited: { r: number; c: number }[];
  path: { r: number; c: number }[];
  timeMs: number;
  found: boolean;
  turns: number;
  pathCost: number;
}

export interface PathfindingOptions {
  penalizeTurns?: boolean;
}

const SQRT2 = Math.SQRT2;

const getHeuristic = (
  r1: number,
  c1: number,
  r2: number,
  c2: number,
  weight: number,
  allowDiagonals: boolean
): number => {
  const dr = Math.abs(r1 - r2);
  const dc = Math.abs(c1 - c2);
  if (allowDiagonals) {
    return weight * (Math.min(dr, dc) * SQRT2 + Math.abs(dr - dc));
  }
  return weight * (dr + dc);
};

const isInBounds = (r: number, c: number, numRows: number, numCols: number): boolean =>
  r >= 0 && r < numRows && c >= 0 && c < numCols;

export const computeTurnCount = (
  start: [number, number],
  path: { r: number; c: number }[],
  goal: [number, number]
): number => {
  const full = [{ r: start[0], c: start[1] }, ...path, { r: goal[0], c: goal[1] }];
  if (full.length < 3) return 0;

  let turns = 0;
  let prevDr = full[1].r - full[0].r;
  let prevDc = full[1].c - full[0].c;

  for (let i = 2; i < full.length; i++) {
    const dr = full[i].r - full[i - 1].r;
    const dc = full[i].c - full[i - 1].c;
    if (dr !== prevDr || dc !== prevDc) {
      turns++;
      prevDr = dr;
      prevDc = dc;
    }
  }
  return turns;
};

export const computePathCost = (
  start: [number, number],
  path: { r: number; c: number }[],
  goal: [number, number],
  grid: GridCell[][],
  numRows: number,
  numCols: number
): number => {
  const full = [{ r: start[0], c: start[1] }, ...path, { r: goal[0], c: goal[1] }];
  if (full.length < 2) return 0;

  let cost = 0;
  for (let i = 1; i < full.length; i++) {
    const prev = full[i - 1];
    const curr = full[i];
    const stepBase = prev.r !== curr.r && prev.c !== curr.c ? SQRT2 : 1;
    const mult =
      isInBounds(curr.r, curr.c, numRows, numCols) && grid[curr.r][curr.c].type === 'weight'
        ? TERRAIN_WEIGHT_COST
        : 1;
    cost += stepBase * mult;
  }
  return Number(cost.toFixed(1));
};

export const runPathfinder = (
  algorithm: AlgorithmType,
  grid: GridCell[][],
  start: [number, number],
  goal: [number, number],
  allowDiagonals: boolean,
  weight: number,
  numRows: number,
  numCols: number,
  options?: PathfindingOptions
): PathfindingResult => {
  const t0 = performance.now();
  const penalizeTurns = options?.penalizeTurns ?? false;

  const startNode = { r: start[0], c: start[1] };
  const goalNode = { r: goal[0], c: goal[1] };

  if (
    !isInBounds(startNode.r, startNode.c, numRows, numCols) ||
    !isInBounds(goalNode.r, goalNode.c, numRows, numCols)
  ) {
    return { visited: [], path: [], timeMs: 0, found: false, turns: 0, pathCost: 0 };
  }

  if (startNode.r === goalNode.r && startNode.c === goalNode.c) {
    const t1 = performance.now();
    return {
      visited: [],
      path: [],
      timeMs: Number((t1 - t0).toFixed(2)),
      found: true,
      turns: 0,
      pathCost: 0,
    };
  }

  const visitedOrderList: { r: number; c: number }[] = [];
  const parentMap = new Map<string, string>();
  const key = (r: number, c: number) => `${r},${c}`;

  const getNeighbors = (r: number, c: number) => {
    const neighbors: { r: number; c: number; cost: number; dr: number; dc: number }[] = [];
    const cardinalDeltas = [
      { dr: -1, dc: 0, cost: 1 },
      { dr: 1, dc: 0, cost: 1 },
      { dr: 0, dc: -1, cost: 1 },
      { dr: 0, dc: 1, cost: 1 },
    ];
    const diagonalDeltas = [
      { dr: -1, dc: -1, cost: SQRT2 },
      { dr: -1, dc: 1, cost: SQRT2 },
      { dr: 1, dc: -1, cost: SQRT2 },
      { dr: 1, dc: 1, cost: SQRT2 },
    ];

    for (const d of cardinalDeltas) {
      const nr = r + d.dr;
      const nc = c + d.dc;
      if (isInBounds(nr, nc, numRows, numCols) && grid[nr][nc].type !== 'wall') {
        const mult = grid[nr][nc].type === 'weight' ? TERRAIN_WEIGHT_COST : 1;
        neighbors.push({ r: nr, c: nc, cost: d.cost * mult, dr: d.dr, dc: d.dc });
      }
    }

    if (allowDiagonals) {
      for (const d of diagonalDeltas) {
        const nr = r + d.dr;
        const nc = c + d.dc;
        if (!isInBounds(nr, nc, numRows, numCols) || grid[nr][nc].type === 'wall') continue;
        const adj1Blocked = grid[r + d.dr][c].type === 'wall';
        const adj2Blocked = grid[r][c + d.dc].type === 'wall';
        if (!adj1Blocked && !adj2Blocked) {
          const mult = grid[nr][nc].type === 'weight' ? TERRAIN_WEIGHT_COST : 1;
          neighbors.push({ r: nr, c: nc, cost: d.cost * mult, dr: d.dr, dc: d.dc });
        }
      }
    }

    return neighbors;
  };

  let pathFound = false;

  if (algorithm === 'bfs') {
    const queue: { r: number; c: number }[] = [startNode];
    const visitedSet = new Set<string>([key(startNode.r, startNode.c)]);

    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr.r !== startNode.r || curr.c !== startNode.c) {
        visitedOrderList.push({ r: curr.r, c: curr.c });
      }

      if (curr.r === goalNode.r && curr.c === goalNode.c) {
        pathFound = true;
        break;
      }

      for (const next of getNeighbors(curr.r, curr.c)) {
        const nKey = key(next.r, next.c);
        if (!visitedSet.has(nKey)) {
          visitedSet.add(nKey);
          parentMap.set(nKey, key(curr.r, curr.c));
          queue.push(next);
        }
      }
    }
  } else if (algorithm === 'dfs') {
    const stack: { r: number; c: number }[] = [startNode];
    const visitedSet = new Set<string>([key(startNode.r, startNode.c)]);

    while (stack.length > 0) {
      const curr = stack.pop()!;
      if (curr.r !== startNode.r || curr.c !== startNode.c) {
        visitedOrderList.push({ r: curr.r, c: curr.c });
      }

      if (curr.r === goalNode.r && curr.c === goalNode.c) {
        pathFound = true;
        break;
      }

      for (const next of getNeighbors(curr.r, curr.c)) {
        const nKey = key(next.r, next.c);
        if (!visitedSet.has(nKey)) {
          visitedSet.add(nKey);
          parentMap.set(nKey, key(curr.r, curr.c));
          stack.push(next);
        }
      }
    }
  } else if (algorithm === 'dijkstra') {
    const dist = new Map<string, number>();
    const visitedSet = new Set<string>();
    const pq: { r: number; c: number; g: number; dr: number; dc: number }[] = [];

    dist.set(key(startNode.r, startNode.c), 0);
    pq.push({ ...startNode, g: 0, dr: 0, dc: 0 });

    while (pq.length > 0) {
      pq.sort((a, b) => a.g - b.g);
      const curr = pq.shift()!;

      const currKey = key(curr.r, curr.c);
      if (visitedSet.has(currKey)) continue;
      visitedSet.add(currKey);

      if (curr.r !== startNode.r || curr.c !== startNode.c) {
        visitedOrderList.push({ r: curr.r, c: curr.c });
      }

      if (curr.r === goalNode.r && curr.c === goalNode.c) {
        pathFound = true;
        break;
      }

      for (const neighbor of getNeighbors(curr.r, curr.c)) {
        const nKey = key(neighbor.r, neighbor.c);
        const turnCost =
          penalizeTurns && (curr.dr !== 0 || curr.dc !== 0) && (curr.dr !== neighbor.dr || curr.dc !== neighbor.dc)
            ? TURN_PENALTY_COST
            : 0;
        const newCost = curr.g + neighbor.cost + turnCost;
        const curBest = dist.get(nKey) ?? Infinity;

        if (newCost < curBest) {
          dist.set(nKey, newCost);
          parentMap.set(nKey, currKey);
          pq.push({
            r: neighbor.r,
            c: neighbor.c,
            g: newCost,
            dr: neighbor.dr,
            dc: neighbor.dc,
          });
        }
      }
    }
  } else if (algorithm === 'astar') {
    const gScore = new Map<string, number>();
    const visitedSet = new Set<string>();
    const openSet: { r: number; c: number; f: number; g: number; dr: number; dc: number }[] = [];

    const startKey = key(startNode.r, startNode.c);
    gScore.set(startKey, 0);
    const startH = getHeuristic(startNode.r, startNode.c, goalNode.r, goalNode.c, weight, allowDiagonals);
    openSet.push({ ...startNode, f: startH, g: 0, dr: 0, dc: 0 });

    while (openSet.length > 0) {
      openSet.sort((a, b) => a.f - b.f);
      const curr = openSet.shift()!;

      const currKey = key(curr.r, curr.c);
      if (visitedSet.has(currKey)) continue;
      visitedSet.add(currKey);

      if (curr.r !== startNode.r || curr.c !== startNode.c) {
        visitedOrderList.push({ r: curr.r, c: curr.c });
      }

      if (curr.r === goalNode.r && curr.c === goalNode.c) {
        pathFound = true;
        break;
      }

      for (const neighbor of getNeighbors(curr.r, curr.c)) {
        const nKey = key(neighbor.r, neighbor.c);
        const turnCost =
          penalizeTurns && (curr.dr !== 0 || curr.dc !== 0) && (curr.dr !== neighbor.dr || curr.dc !== neighbor.dc)
            ? TURN_PENALTY_COST
            : 0;
        const tentativeG = curr.g + neighbor.cost + turnCost;
        const currentG = gScore.get(nKey) ?? Infinity;

        if (tentativeG < currentG) {
          gScore.set(nKey, tentativeG);
          const h = getHeuristic(neighbor.r, neighbor.c, goalNode.r, goalNode.c, weight, allowDiagonals);
          parentMap.set(nKey, currKey);
          openSet.push({
            r: neighbor.r,
            c: neighbor.c,
            f: tentativeG + h,
            g: tentativeG,
            dr: neighbor.dr,
            dc: neighbor.dc,
          });
        }
      }
    }
  }

  const path: { r: number; c: number }[] = [];
  if (pathFound) {
    let currKey = key(goalNode.r, goalNode.c);
    const startKey = key(startNode.r, startNode.c);

    while (currKey !== startKey) {
      const [rStr, cStr] = currKey.split(',');
      const r = parseInt(rStr, 10);
      const c = parseInt(cStr, 10);
      if (!(r === goalNode.r && c === goalNode.c)) {
        path.unshift({ r, c });
      }
      const parent = parentMap.get(currKey);
      if (!parent) break;
      currKey = parent;
    }
  }

  const t1 = performance.now();
  return {
    visited: visitedOrderList,
    path,
    timeMs: Number((t1 - t0).toFixed(2)),
    found: pathFound,
    turns: pathFound ? computeTurnCount(start, path, goal) : 0,
    pathCost: pathFound ? computePathCost(start, path, goal, grid, numRows, numCols) : 0,
  };
};

// Lightweight grid-based RRT benchmark (for live ComparisonTab evaluation)
export const runRRTBenchmark = (
  grid: GridCell[][],
  start: [number, number],
  goal: [number, number],
  numRows: number,
  numCols: number,
  trials = 5
): {
  pathLength: number;
  pathCost: number;
  turns: number;
  nodesVisited: number;
  timeMs: number;
  successRate: number;
  found: boolean;
} => {
  if (
    !isInBounds(start[0], start[1], numRows, numCols) ||
    !isInBounds(goal[0], goal[1], numRows, numCols)
  ) {
    return { pathLength: 0, pathCost: 0, turns: 0, nodesVisited: 0, timeMs: 0, successRate: 0, found: false };
  }

  if (start[0] === goal[0] && start[1] === goal[1]) {
    return { pathLength: 0, pathCost: 0, turns: 0, nodesVisited: 1, timeMs: 0, successRate: 100, found: true };
  }

  const isLineClear = (r0: number, c0: number, r1: number, c1: number): boolean => {
    const steps = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0));
    if (steps === 0) return true;
    for (let i = 1; i <= steps; i++) {
      const r = Math.round(r0 + ((r1 - r0) * i) / steps);
      const c = Math.round(c0 + ((c1 - c0) * i) / steps);
      if (!isInBounds(r, c, numRows, numCols) || grid[r][c].type === 'wall') return false;
    }
    return true;
  };

  const maxIterations = Math.max(600, numRows * numCols * 2);
  const stepSize = 2;
  let successes = 0;
  let totalPathLen = 0;
  let totalPathCost = 0;
  let totalTurns = 0;
  let totalNodes = 0;
  let totalTime = 0;

  for (let t = 0; t < trials; t++) {
    const t0 = performance.now();
    const nodes: { r: number; c: number; parent: number }[] = [{ r: start[0], c: start[1], parent: -1 }];
    const seen = new Set<string>([`${start[0]},${start[1]}`]);
    let goalIdx = -1;

    for (let iter = 0; iter < maxIterations; iter++) {
      const sampleGoal = Math.random() < 0.15;
      const randR = sampleGoal ? goal[0] : Math.floor(Math.random() * numRows);
      const randC = sampleGoal ? goal[1] : Math.floor(Math.random() * numCols);

      let nearestIdx = 0;
      let nearestDist = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        const dr = nodes[i].r - randR;
        const dc = nodes[i].c - randC;
        const d = dr * dr + dc * dc;
        if (d < nearestDist) {
          nearestDist = d;
          nearestIdx = i;
        }
      }

      const nearest = nodes[nearestIdx];
      const dist = Math.sqrt(nearestDist);
      if (dist === 0) continue;

      const scale = Math.min(1, stepSize / dist);
      const newR = Math.max(0, Math.min(numRows - 1, Math.round(nearest.r + (randR - nearest.r) * scale)));
      const newC = Math.max(0, Math.min(numCols - 1, Math.round(nearest.c + (randC - nearest.c) * scale)));
      const nKey = `${newR},${newC}`;

      if (seen.has(nKey) || !isLineClear(nearest.r, nearest.c, newR, newC)) continue;

      seen.add(nKey);
      const newIdx = nodes.length;
      nodes.push({ r: newR, c: newC, parent: nearestIdx });

      const goalDist = Math.hypot(goal[0] - newR, goal[1] - newC);
      if (goalDist <= stepSize && isLineClear(newR, newC, goal[0], goal[1])) {
        if (newR === goal[0] && newC === goal[1]) {
          goalIdx = newIdx;
        } else {
          goalIdx = nodes.length;
          nodes.push({ r: goal[0], c: goal[1], parent: newIdx });
        }
        break;
      }
    }

    totalTime += performance.now() - t0;
    totalNodes += nodes.length;

    if (goalIdx !== -1) {
      successes++;
      const seq: { r: number; c: number }[] = [];
      let curr = goalIdx;
      while (curr !== -1) {
        seq.unshift({ r: nodes[curr].r, c: nodes[curr].c });
        curr = nodes[curr].parent;
      }
      let len = 0;
      let cost = 0;
      let turns = 0;
      let prevDr = seq.length >= 2 ? seq[1].r - seq[0].r : 0;
      let prevDc = seq.length >= 2 ? seq[1].c - seq[0].c : 0;
      for (let i = 1; i < seq.length; i++) {
        const dr = seq[i].r - seq[i - 1].r;
        const dc = seq[i].c - seq[i - 1].c;
        const d = Math.hypot(dr, dc);
        len += d;
        const mult =
          isInBounds(seq[i].r, seq[i].c, numRows, numCols) && grid[seq[i].r][seq[i].c].type === 'weight'
            ? TERRAIN_WEIGHT_COST
            : 1;
        cost += d * mult;
        if (i >= 2 && (dr !== prevDr || dc !== prevDc)) {
          turns++;
          prevDr = dr;
          prevDc = dc;
        }
      }
      totalPathLen += len;
      totalPathCost += cost;
      totalTurns += turns;
    }
  }

  return {
    pathLength: successes > 0 ? Number((totalPathLen / successes).toFixed(1)) : 0,
    pathCost: successes > 0 ? Number((totalPathCost / successes).toFixed(1)) : 0,
    turns: successes > 0 ? Math.round(totalTurns / successes) : 0,
    nodesVisited: Math.round(totalNodes / trials),
    timeMs: Number((totalTime / trials).toFixed(2)),
    successRate: Math.round((successes / trials) * 100),
    found: successes > 0,
  };
};

// Synchronized multi-unit fleet simulation with Wait-in-Place collision resolution
export interface FleetUnitRouteInput {
  id: string;
  start: [number, number];
  goal: [number, number];
  algorithm: AlgorithmType;
  allowDiagonals: boolean;
  weight: number;
  penalizeTurns: boolean;
}

export interface FleetUnitSchedule {
  id: string;
  found: boolean;
  rawPathLength: number;
  pathCost: number;
  turns: number;
  waitSteps: number;
  timeline: { r: number; c: number; waiting: boolean }[];
}

export const simulateFleetRoutes = (
  units: FleetUnitRouteInput[],
  baseGrid: GridCell[][],
  numRows: number,
  numCols: number
): { schedules: FleetUnitSchedule[]; maxSteps: number; totalWaits: number } => {
  // Compute planned spatial paths first
  const planned = units.map((u) => {
    const res = runPathfinder(
      u.algorithm,
      baseGrid,
      u.start,
      u.goal,
      u.allowDiagonals,
      u.weight,
      numRows,
      numCols,
      { penalizeTurns: u.penalizeTurns }
    );
    const coords: { r: number; c: number }[] = res.found
      ? [{ r: u.start[0], c: u.start[1] }, ...res.path, { r: u.goal[0], c: u.goal[1] }]
      : [{ r: u.start[0], c: u.start[1] }];
    return {
      unit: u,
      res,
      coords,
      cursor: 0,
      waitSteps: 0,
      timeline: [{ r: u.start[0], c: u.start[1], waiting: false }],
    };
  });

  const maxTicks = Math.max(120, numRows * numCols);
  let totalWaits = 0;

  for (let tick = 0; tick < maxTicks; tick++) {
    const allDone = planned.every((p) => !p.res.found || p.cursor >= p.coords.length - 1);
    if (allDone) break;

    const reservedNext = new Set<string>();
    const claimedEdges = new Set<string>();

    // Priority order: units earlier in the list reserve their next cell first
    for (let i = 0; i < planned.length; i++) {
      const p = planned[i];
      const curr = p.coords[p.cursor];

      if (!p.res.found || p.cursor >= p.coords.length - 1) {
        const stayKey = `${curr.r},${curr.c}`;
        reservedNext.add(stayKey);
        p.timeline.push({ r: curr.r, c: curr.c, waiting: false });
        continue;
      }

      const next = p.coords[p.cursor + 1];
      const nextKey = `${next.r},${next.c}`;
      const currKey = `${curr.r},${curr.c}`;
      const reverseEdgeKey = `${nextKey}->${currKey}`;

      // Check vertex conflict & head-on swap conflict
      const vertexBusy = reservedNext.has(nextKey);
      const swapConflict = claimedEdges.has(reverseEdgeKey);

      if (vertexBusy || swapConflict) {
        p.waitSteps++;
        totalWaits++;
        reservedNext.add(currKey);
        p.timeline.push({ r: curr.r, c: curr.c, waiting: true });
      } else {
        p.cursor++;
        reservedNext.add(nextKey);
        claimedEdges.add(`${currKey}->${nextKey}`);
        p.timeline.push({ r: next.r, c: next.c, waiting: false });
      }
    }
  }

  const schedules: FleetUnitSchedule[] = planned.map((p) => ({
    id: p.unit.id,
    found: p.res.found,
    rawPathLength: p.res.found ? p.res.path.length + 1 : 0,
    pathCost: p.res.pathCost,
    turns: p.res.turns,
    waitSteps: p.waitSteps,
    timeline: p.timeline,
  }));

  const maxSteps = Math.max(...schedules.map((s) => s.timeline.length), 1);
  return { schedules, maxSteps, totalWaits };
};
