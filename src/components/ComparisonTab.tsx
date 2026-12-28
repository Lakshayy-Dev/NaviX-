import { useEffect, useState, useRef, useCallback, useMemo } from 'react';
import {
  Download,
  RefreshCw,
  Award,
  Route,
  Network,
  CheckCircle2,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  Flag,
} from 'lucide-react';
import { AlgorithmMetrics, AlgorithmType, CellType, LogEntry } from '../types';
import { PathfindingResult, runPathfinder, runRRTBenchmark } from '../utils/pathfinding';

interface ComparisonTabProps {
  gridDensity: number;
  allowDiagonals: boolean;
  penalizeTurns: boolean;
  weight: number;
  walls: [number, number][];
  weights: [number, number][];
  start: [number, number];
  goal: [number, number];
  onAddLog: (text: string, type?: LogEntry['type']) => void;
}

const RACE_ALGORITHMS: { type: AlgorithmType; label: string; color: string }[] = [
  { type: 'astar', label: 'A* Search', color: '#00f0ff' },
  { type: 'dijkstra', label: "Dijkstra's", color: '#2ae500' },
  { type: 'bfs', label: 'BFS', color: '#38bdf8' },
  { type: 'dfs', label: 'DFS', color: '#facc15' },
];

function RaceMiniCanvas({
  gridDensity,
  walls,
  weights,
  start,
  goal,
  result,
  step,
  accentColor,
}: {
  gridDensity: number;
  walls: [number, number][];
  weights: [number, number][];
  start: [number, number];
  goal: [number, number];
  result: PathfindingResult;
  step: number;
  accentColor: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const px = 220;
    const cell = px / gridDensity;

    ctx.fillStyle = '#0b0e14';
    ctx.fillRect(0, 0, px, px);

    // Weighted zones
    ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
    for (const [r, c] of weights) {
      ctx.fillRect(c * cell, r * cell, cell, cell);
    }

    // Visited cells up to current race step
    const limit = Math.min(step, result.visited.length);
    ctx.fillStyle = `${accentColor}44`;
    for (let i = 0; i < limit; i++) {
      const node = result.visited[i];
      ctx.fillRect(node.c * cell, node.r * cell, cell, cell);
    }

    // Walls
    ctx.fillStyle = '#32353c';
    for (const [r, c] of walls) {
      ctx.fillRect(c * cell, r * cell, cell, cell);
    }

    // Path once finished exploring
    if (result.found && step >= result.visited.length) {
      ctx.fillStyle = accentColor;
      for (const node of result.path) {
        ctx.fillRect(node.c * cell, node.r * cell, cell, cell);
      }
    }

    // Start & Goal
    ctx.fillStyle = '#2ae500';
    ctx.fillRect(start[1] * cell, start[0] * cell, Math.max(cell, 3), Math.max(cell, 3));
    ctx.fillStyle = '#ffb4ab';
    ctx.fillRect(goal[1] * cell, goal[0] * cell, Math.max(cell, 3), Math.max(cell, 3));
  }, [gridDensity, walls, weights, start, goal, result, step, accentColor]);

  return (
    <canvas
      ref={canvasRef}
      width={220}
      height={220}
      className="w-full aspect-square rounded border border-[#3b494b]/40 bg-[#0b0e14]"
    />
  );
}

export default function ComparisonTab({
  gridDensity,
  allowDiagonals,
  penalizeTurns,
  weight,
  walls,
  weights,
  start,
  goal,
  onAddLog,
}: ComparisonTabProps) {
  const [metricsList, setMetricsList] = useState<AlgorithmMetrics[]>([]);
  const [runningBenchmark, setRunningBenchmark] = useState<boolean>(false);
  const [raceResults, setRaceResults] = useState<Record<AlgorithmType, PathfindingResult> | null>(null);
  const [showRace, setShowRace] = useState<boolean>(false);
  const [racePlaying, setRacePlaying] = useState<boolean>(false);
  const [raceStep, setRaceStep] = useState<number>(0);
  const [raceSpeed, setRaceSpeed] = useState<number>(4);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const raceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const maxRaceSteps = useMemo(() => {
    if (!raceResults) return 1;
    return Math.max(
      raceResults.astar.visited.length,
      raceResults.dijkstra.visited.length,
      raceResults.bfs.visited.length,
      raceResults.dfs.visited.length,
      1
    );
  }, [raceResults]);

  const calculateBenchmark = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    setRunningBenchmark(true);

    const numRows = gridDensity;
    const numCols = gridDensity;
    const totalCells = Math.max(1, numRows * numCols);
    const wallKeySet = new Set(walls.map(([r, c]) => `${r},${c}`));
    const weightKeySet = new Set(weights.map(([r, c]) => `${r},${c}`));

    const gridRepresentation = Array.from({ length: numRows }, (_, r) =>
      Array.from({ length: numCols }, (_, c) => {
        let type: CellType = 'empty';
        if (r === start[0] && c === start[1]) type = 'start';
        else if (r === goal[0] && c === goal[1]) type = 'goal';
        else if (wallKeySet.has(`${r},${c}`)) type = 'wall';
        else if (weightKeySet.has(`${r},${c}`)) type = 'weight';
        return { r, c, type };
      })
    );

    const opts = { penalizeTurns };
    const astarRes = runPathfinder('astar', gridRepresentation, start, goal, allowDiagonals, weight, numRows, numCols, opts);
    const dijkstraRes = runPathfinder('dijkstra', gridRepresentation, start, goal, allowDiagonals, weight, numRows, numCols, opts);
    const bfsRes = runPathfinder('bfs', gridRepresentation, start, goal, allowDiagonals, weight, numRows, numCols, opts);
    const dfsRes = runPathfinder('dfs', gridRepresentation, start, goal, allowDiagonals, weight, numRows, numCols, opts);
    const rrtRes = runRRTBenchmark(gridRepresentation, start, goal, numRows, numCols, 5);

    const astarLen = astarRes.found ? astarRes.path.length + 1 : 0;
    const dijkstraLen = dijkstraRes.found ? dijkstraRes.path.length + 1 : 0;
    const bfsLen = bfsRes.found ? bfsRes.path.length + 1 : 0;
    const dfsLen = dfsRes.found ? dfsRes.path.length + 1 : 0;

    const validCosts = [
      astarRes.pathCost,
      dijkstraRes.pathCost,
      bfsRes.pathCost,
      dfsRes.pathCost,
      rrtRes.pathCost,
    ].filter((c) => c > 0);
    const bestCost = validCosts.length > 0 ? Math.min(...validCosts) : 0;

    const validLengths = [astarLen, dijkstraLen, bfsLen, dfsLen, rrtRes.pathLength].filter((l) => l > 0);
    const bestPathLen = validLengths.length > 0 ? Math.min(...validLengths) : 0;

    const computeScore = (
      cost: number,
      visitedCount: number,
      successRate: number,
      found: boolean
    ): number => {
      if (!found || successRate === 0) return 0;
      const optRatio = cost > 0 && bestCost > 0 ? Math.min(1, bestCost / cost) : 1;
      const exploreEfficiency = Math.max(0, 1 - visitedCount / totalCells);
      const raw = optRatio * 45 + exploreEfficiency * 35 + (successRate / 100) * 20;
      return Number(Math.max(0, Math.min(100, raw)).toFixed(1));
    };

    const rawMetrics: Omit<AlgorithmMetrics, 'status'>[] = [
      {
        name: 'A* Search Optimizer',
        type: 'astar',
        pathLength: astarLen,
        pathCost: astarRes.pathCost,
        turns: astarRes.turns,
        nodesVisited: astarRes.visited.length,
        execTimeMs: astarRes.timeMs,
        successRate: astarRes.found ? 100 : 0,
        efficiencyScore: computeScore(astarRes.pathCost, astarRes.visited.length, astarRes.found ? 100 : 0, astarRes.found),
      },
      {
        name: "Dijkstra's Shortest Path",
        type: 'dijkstra',
        pathLength: dijkstraLen,
        pathCost: dijkstraRes.pathCost,
        turns: dijkstraRes.turns,
        nodesVisited: dijkstraRes.visited.length,
        execTimeMs: dijkstraRes.timeMs,
        successRate: dijkstraRes.found ? 100 : 0,
        efficiencyScore: computeScore(dijkstraRes.pathCost, dijkstraRes.visited.length, dijkstraRes.found ? 100 : 0, dijkstraRes.found),
      },
      {
        name: 'Breadth-First Explorer',
        type: 'bfs',
        pathLength: bfsLen,
        pathCost: bfsRes.pathCost,
        turns: bfsRes.turns,
        nodesVisited: bfsRes.visited.length,
        execTimeMs: bfsRes.timeMs,
        successRate: bfsRes.found ? 100 : 0,
        efficiencyScore: computeScore(bfsRes.pathCost, bfsRes.visited.length, bfsRes.found ? 100 : 0, bfsRes.found),
      },
      {
        name: 'Depth-First Pathfinder',
        type: 'dfs',
        pathLength: dfsLen,
        pathCost: dfsRes.pathCost,
        turns: dfsRes.turns,
        nodesVisited: dfsRes.visited.length,
        execTimeMs: dfsRes.timeMs,
        successRate: dfsRes.found ? 100 : 0,
        efficiencyScore: computeScore(dfsRes.pathCost, dfsRes.visited.length, dfsRes.found ? 100 : 0, dfsRes.found),
      },
      {
        name: 'RRT (Rapidly-exploring Tree)',
        type: 'rrt',
        pathLength: rrtRes.pathLength,
        pathCost: rrtRes.pathCost,
        turns: rrtRes.turns,
        nodesVisited: rrtRes.nodesVisited,
        execTimeMs: rrtRes.timeMs,
        successRate: rrtRes.successRate,
        efficiencyScore: computeScore(rrtRes.pathCost, rrtRes.nodesVisited, rrtRes.successRate, rrtRes.found),
      },
    ];

    const bestScore = Math.max(...rawMetrics.map((m) => m.efficiencyScore), 0);
    const fastestTime = rawMetrics.some((m) => m.successRate > 0)
      ? Math.min(...rawMetrics.filter((m) => m.successRate > 0).map((m) => m.execTimeMs))
      : Infinity;

    const currentMetrics: AlgorithmMetrics[] = rawMetrics.map((m) => {
      let status: AlgorithmMetrics['status'] = 'STABLE';
      if (m.successRate === 0) {
        status = 'INEFFICIENT';
      } else if (m.efficiencyScore === bestScore && bestScore > 0) {
        status = 'OPTIMAL';
      } else if (m.execTimeMs === fastestTime && m.efficiencyScore >= bestScore * 0.8) {
        status = 'FASTEST';
      } else if (m.pathLength > bestPathLen * 1.4) {
        status = 'SUBOPTIMAL';
      } else if (m.efficiencyScore < bestScore * 0.7) {
        status = 'INEFFICIENT';
      }
      return { ...m, status };
    });

    timerRef.current = setTimeout(() => {
      setMetricsList(currentMetrics);
      setRaceResults({
        astar: astarRes,
        dijkstra: dijkstraRes,
        bfs: bfsRes,
        dfs: dfsRes,
      });
      setRaceStep(0);
      setRacePlaying(false);
      setRunningBenchmark(false);
      timerRef.current = null;
      onAddLog('Pathfinding performance benchmark calculated across active grid topology.', 'success');
    }, 200);
  }, [gridDensity, allowDiagonals, penalizeTurns, weight, walls, weights, start, goal, onAddLog]);

  useEffect(() => {
    calculateBenchmark();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [calculateBenchmark]);

  useEffect(() => {
    if (!racePlaying || !showRace) {
      if (raceTimerRef.current) {
        clearInterval(raceTimerRef.current);
        raceTimerRef.current = null;
      }
      return;
    }

    raceTimerRef.current = setInterval(() => {
      setRaceStep((prev) => {
        if (prev >= maxRaceSteps) return prev;
        return Math.min(maxRaceSteps, prev + raceSpeed);
      });
    }, 24);

    return () => {
      if (raceTimerRef.current) {
        clearInterval(raceTimerRef.current);
        raceTimerRef.current = null;
      }
    };
  }, [racePlaying, showRace, maxRaceSteps, raceSpeed]);

  useEffect(() => {
    if (racePlaying && raceStep >= maxRaceSteps) {
      setRacePlaying(false);
    }
  }, [racePlaying, raceStep, maxRaceSteps]);

  const handleToggleWatchRace = () => {
    if (!showRace) {
      setShowRace(true);
      setRaceStep(0);
      setRacePlaying(true);
    } else {
      setShowRace(false);
      setRacePlaying(false);
    }
  };

  const anyPathFound = metricsList.some((m) => m.successRate > 0);
  const bestAlgo = anyPathFound
    ? metricsList.reduce(
        (best, curr) => (curr.efficiencyScore > best.efficiencyScore ? curr : best),
        metricsList[0]
      )
    : null;

  const maxExecTime = Math.max(...metricsList.map((item) => item.execTimeMs), 0.01);
  const maxVisited = Math.max(...metricsList.map((item) => item.nodesVisited), 1);

  const handleExportCSV = () => {
    let csvContent =
      'Algorithm,Path Length (cells),Path Cost,Turns,Nodes Visited,Exec Time (ms),Success Rate,Efficiency Score,Status\n';
    metricsList.forEach((m) => {
      csvContent += `"${m.name}",${m.pathLength},${m.pathCost},${m.turns},${m.nodesVisited},${m.execTimeMs},${m.successRate}%,${m.efficiencyScore},${m.status}\n`;
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'navix_algorithm_benchmark_report.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 p-6 md:p-8 bg-[#10131a] relative text-white">
      <div className="absolute inset-0 bg-grid-pattern pointer-events-none z-0" />
      <div
        className="absolute inset-0 pointer-events-none z-0 opacity-50"
        style={{
          background: 'radial-gradient(circle at 50% 0%, rgba(0, 219, 233, 0.08) 0%, transparent 60%)',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto flex flex-col gap-6">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 border-b border-[#3b494b]/30 pb-4">
          <div>
            <h1 className="font-sans text-2xl font-bold text-white">Algorithm Comparison</h1>
            <p className="font-sans text-xs text-[#b9cacb]/80 mt-1">
              Live benchmarks on the active {gridDensity}×{gridDensity} grid
              {weights.length > 0 ? ` (${weights.length} slow-zone cells)` : ''}.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleToggleWatchRace}
              disabled={!raceResults}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-colors border ${
                showRace
                  ? 'bg-[#00dbe9] border-[#00dbe9] text-[#002022]'
                  : 'bg-[#00dbe9]/15 border-[#00dbe9]/60 text-[#00dbe9] hover:bg-[#00dbe9] hover:text-[#002022]'
              }`}
            >
              <Flag className="w-3.5 h-3.5" /> {showRace ? 'Hide Race' : 'Watch Race'}
            </button>
            <button
              onClick={handleExportCSV}
              disabled={metricsList.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-[#3b494b] rounded-lg text-[#b9cacb] font-mono text-xs hover:bg-[#32353c]/30 transition-colors disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button
              onClick={calculateBenchmark}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1d2026] border border-[#3b494b]/50 rounded-lg text-[#00dbe9] font-mono text-xs hover:bg-[#32353c]/50 transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${runningBenchmark ? 'animate-spin' : ''}`} /> Run
            </button>
          </div>
        </header>

        {/* Interactive Side-by-Side Watch Race */}
        {showRace && raceResults && (
          <section className="glass-panel rounded-xl p-5 border border-[#00dbe9]/40 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3b494b]/30 pb-3">
              <div>
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#00dbe9] flex items-center gap-1.5">
                  <Flag className="w-4 h-4" />
                  Side-by-Side Race Replay
                </h2>
                <p className="font-mono text-[10px] text-[#849495] mt-0.5">
                  Step {raceStep} / {maxRaceSteps} — Amber cells are 5× slow zones.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (raceStep >= maxRaceSteps) setRaceStep(0);
                    setRacePlaying((p) => !p);
                  }}
                  className="px-3 py-1.5 rounded-sm bg-[#00f0ff] text-[#002022] font-mono text-[10px] font-bold uppercase flex items-center gap-1"
                >
                  {racePlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {racePlaying ? 'Pause' : 'Play'}
                </button>
                <button
                  onClick={() => {
                    setRaceStep(0);
                    setRacePlaying(true);
                  }}
                  className="p-1.5 rounded-sm border border-[#3b494b] text-[#b9cacb] hover:text-white"
                  title="Restart race"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <select
                  value={raceSpeed}
                  onChange={(e) => setRaceSpeed(Number(e.target.value))}
                  className="bg-[#1d2026] border border-[#3b494b] rounded-sm font-mono text-[10px] px-2 py-1 text-white"
                >
                  <option value={1}>1× Speed</option>
                  <option value={4}>4× Speed</option>
                  <option value={10}>10× Speed</option>
                  <option value={25}>25× Speed</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {RACE_ALGORITHMS.map((alg) => {
                const res = raceResults[alg.type];
                const done = raceStep >= res.visited.length;
                const shownVisited = Math.min(raceStep, res.visited.length);

                return (
                  <div
                    key={alg.type}
                    className="bg-[#10131a]/80 border border-[#3b494b]/40 rounded-lg p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="font-mono text-xs font-bold"
                        style={{ color: alg.color }}
                      >
                        {alg.label}
                      </span>
                      <span className="font-mono text-[9px] text-[#849495] uppercase">
                        {done ? (res.found ? 'DONE' : 'NO PATH') : 'SEARCHING'}
                      </span>
                    </div>

                    <RaceMiniCanvas
                      gridDensity={gridDensity}
                      walls={walls}
                      weights={weights}
                      start={start}
                      goal={goal}
                      result={res}
                      step={raceStep}
                      accentColor={alg.color}
                    />

                    <div className="grid grid-cols-3 gap-1 font-mono text-[9px] text-center">
                      <div className="bg-[#1d2026] rounded p-1">
                        <span className="block text-[#849495]">NODES</span>
                        <span className="text-white font-bold">{shownVisited}</span>
                      </div>
                      <div className="bg-[#1d2026] rounded p-1">
                        <span className="block text-[#849495]">COST</span>
                        <span className="text-white font-bold">
                          {done && res.found ? res.pathCost : '—'}
                        </span>
                      </div>
                      <div className="bg-[#1d2026] rounded p-1">
                        <span className="block text-[#849495]">TURNS</span>
                        <span className="text-white font-bold">
                          {done && res.found ? res.turns : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Recommendation Banner */}
        {bestAlgo ? (
          <section className="bg-[#1d2026]/60 backdrop-blur-xl border border-[#00dbe9]/40 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden shadow-[0_0_30px_rgba(0,219,233,0.05)]">
            <div className="absolute top-0 left-0 w-1 h-full bg-[#00dbe9]" />
            <div className="absolute right-0 top-0 w-64 h-full bg-gradient-to-l from-[#00dbe9]/10 to-transparent pointer-events-none" />

            <div className="flex items-center gap-4 z-10">
              <div className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-full bg-[#0b0e14] flex items-center justify-center border border-[#00dbe9]/50 shadow-[inset_0_0_15px_rgba(0,219,233,0.2)]">
                <Award className="w-7 h-7 sm:w-8 sm:h-8 text-[#00dbe9]" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 bg-[#00dbe9]/10 border border-[#00dbe9]/30 rounded text-[#00dbe9] font-mono text-[9px] uppercase tracking-wider">
                    Recommended
                  </span>
                  <span className="font-mono text-[10px] text-[#849495]">[SYS_EVAL_PASS]</span>
                </div>
                <h2 className="font-sans text-xl font-bold text-white mb-1">{bestAlgo.name}</h2>
                <p className="font-sans text-xs text-[#b9cacb]/80 max-w-xl">
                  {bestAlgo.type === 'astar' && 'A* delivers the strongest balance of path cost optimality and node efficiency using heuristic guidance.'}
                  {bestAlgo.type === 'rrt' && 'RRT reached the goal by expanding a randomized tree quickly across the active free space.'}
                  {bestAlgo.type === 'dijkstra' && "Dijkstra's algorithm guarantees the lowest-cost path across both free cells and slow zones."}
                  {bestAlgo.type === 'bfs' && 'Breadth-First Search guarantees the fewest-step corridor across unweighted cells.'}
                  {bestAlgo.type === 'dfs' && 'Depth-First Search located a valid path quickly, though without optimality guarantees.'}
                </p>
              </div>
            </div>

            <div className="md:text-right z-10 md:pl-6 md:border-l border-[#3b494b]/30 flex flex-col justify-center shrink-0">
              <div className="font-sans text-3xl font-extrabold text-[#00dbe9] leading-none tracking-tighter">
                {bestAlgo.efficiencyScore}
                <span className="text-xs text-[#849495] ml-0.5">/100</span>
              </div>
              <div className="font-mono text-[10px] text-[#b9cacb]/60 uppercase tracking-widest mt-1">
                Composite Score
              </div>
            </div>
          </section>
        ) : (
          metricsList.length > 0 && (
            <section className="bg-[#93000a]/20 border border-red-500/40 rounded-xl p-5 flex items-center gap-4">
              <AlertTriangle className="w-8 h-8 text-red-400 shrink-0" />
              <div>
                <h2 className="font-sans text-base font-bold text-red-300">No Valid Corridor Found</h2>
                <p className="font-sans text-xs text-[#b9cacb]/80 mt-0.5">
                  None of the algorithms could connect start [{start[0]}, {start[1]}] to goal [{goal[0]}, {goal[1]}]. Clear obstructing walls in the Simulator or load a preset.
                </p>
              </div>
            </section>
          )
        )}

        {/* Charts */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-[#1d2026]/30 border border-[#3b494b]/20 rounded-xl p-5 backdrop-blur-md flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-mono text-xs font-bold text-white flex items-center gap-1.5">
                <Route className="w-4 h-4 text-[#849495]" />
                Execution Time Distribution
              </h3>
              <span className="font-mono text-[10px] text-[#849495] uppercase">T(ms) / Algorithm</span>
            </div>

            <div className="flex-1 flex items-end justify-around gap-2 pt-6 border-b border-[#3b494b]/30 relative h-48 pb-2">
              <div className="absolute left-0 w-full border-t border-[#3b494b]/10 border-dashed" style={{ bottom: '25%' }} />
              <div className="absolute left-0 w-full border-t border-[#3b494b]/10 border-dashed" style={{ bottom: '50%' }} />
              <div className="absolute left-0 w-full border-t border-[#3b494b]/10 border-dashed" style={{ bottom: '75%' }} />

              {metricsList.map((m) => {
                const heightPercentage =
                  m.execTimeMs > 0 ? Math.max(6, Math.min(92, (m.execTimeMs / maxExecTime) * 90)) : 2;
                return (
                  <div key={m.type} className="flex flex-col items-center justify-end w-full h-full">
                    <span className="font-mono text-[9px] text-[#b9cacb]/80 mb-1">{m.execTimeMs}ms</span>
                    <div
                      className={`w-full max-w-[32px] border rounded-t-sm transition-all duration-300 ${
                        m.type === bestAlgo?.type
                          ? 'bg-[#00dbe9]/85 border-[#00dbe9] shadow-[0_0_12px_rgba(0,219,233,0.4)]'
                          : 'bg-[#32353c]/85 border-[#3b494b]'
                      }`}
                      style={{ height: `${heightPercentage}%` }}
                    />
                    <div className="mt-2 font-mono text-[10px] text-[#b9cacb]/80 uppercase">
                      {m.type.substring(0, 3)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-[#1d2026]/30 border border-[#3b494b]/20 rounded-xl p-5 backdrop-blur-md flex flex-col">
            <h3 className="font-mono text-xs font-bold text-white flex items-center gap-1.5 mb-4">
              <Network className="w-4 h-4 text-[#849495]" />
              Computational Load Analysis
            </h3>

            <div className="flex flex-col gap-3.5 flex-1 justify-center">
              {metricsList.map((m) => {
                const progressWidth =
                  m.nodesVisited > 0 ? Math.max(4, Math.min(100, (m.nodesVisited / maxVisited) * 100)) : 0;

                let barColor = 'bg-[#00dbe9]/80';
                if (m.status === 'INEFFICIENT') barColor = 'bg-red-500/70';
                else if (m.status === 'STABLE') barColor = 'bg-[#849495]';
                else if (m.status === 'SUBOPTIMAL') barColor = 'bg-amber-400/70';

                return (
                  <div key={m.type}>
                    <div className="flex justify-between font-mono text-[11px] mb-1">
                      <span className="text-[#b9cacb]">{m.name}</span>
                      <span className={m.status === 'OPTIMAL' ? 'text-[#00dbe9]' : 'text-[#849495]'}>
                        {m.nodesVisited} Nodes
                      </span>
                    </div>
                    <div className="w-full bg-[#0b0e14] h-2.5 rounded-full overflow-hidden border border-[#3b494b]/30 flex">
                      <div
                        className={`h-full ${barColor} transition-all duration-500`}
                        style={{ width: `${progressWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              <div className="p-2.5 mt-1 bg-[#0b0e14]/50 border border-[#3b494b]/20 rounded flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2ff801] shrink-0 mt-0.5" />
                <p className="font-sans text-[11px] text-[#b9cacb]/80 leading-relaxed">
                  Scores combine path cost optimality (45%), exploration efficiency (35%), and success rate (20%), clamped between 0 and 100.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Table */}
        <section className="bg-[#0b0e14]/80 backdrop-blur-md border border-[#3b494b]/30 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-[#3b494b]/30 bg-[#32353c]/20 flex justify-between items-center">
            <h3 className="font-mono text-xs font-bold text-white uppercase">[COMPREHENSIVE_READOUTS]</h3>
            <span className="font-mono text-[9px] text-[#b9cacb] uppercase tracking-wider">
              Live Telemetry Linked
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-[#32353c]/40 border-b border-[#3b494b]/40 font-mono text-[10px] text-[#849495] uppercase tracking-wider">
                  <th className="p-3 pl-4">Algorithm</th>
                  <th className="p-3 text-right">Length</th>
                  <th className="p-3 text-right">Cost</th>
                  <th className="p-3 text-right">Turns</th>
                  <th className="p-3 text-right">Nodes</th>
                  <th className="p-3 text-right">Time (ms)</th>
                  <th className="p-3 text-center">Success</th>
                  <th className="p-3 text-right">Score</th>
                  <th className="p-3 pr-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs">
                {metricsList.map((m) => {
                  const isOptimal = m.status === 'OPTIMAL';
                  const isFastest = m.status === 'FASTEST';

                  let statusBadgeStyle = 'bg-[#32353c] border-[#3b494b] text-[#b9cacb]';
                  if (isOptimal) statusBadgeStyle = 'bg-[#00f0ff]/10 border-[#00dbe9]/50 text-[#00dbe9]';
                  else if (isFastest) statusBadgeStyle = 'bg-[#2ae500]/10 border-[#2ff801]/50 text-[#2ae500]';
                  else if (m.status === 'INEFFICIENT') statusBadgeStyle = 'bg-[#93000a]/20 border-red-500/50 text-red-400';
                  else if (m.status === 'SUBOPTIMAL') statusBadgeStyle = 'bg-amber-500/10 border-amber-400/50 text-amber-300';

                  return (
                    <tr
                      key={m.type}
                      className={`border-b border-[#3b494b]/20 transition-colors ${isOptimal ? 'bg-[#00f0ff]/5' : ''}`}
                    >
                      <td className="p-3 pl-4 font-semibold text-[#dbfcff]">{m.name}</td>
                      <td className="p-3 text-right text-white">
                        {m.successRate > 0 ? m.pathLength.toFixed(1) : 'No Path'}
                      </td>
                      <td className="p-3 text-right text-amber-200">
                        {m.successRate > 0 ? m.pathCost.toFixed(1) : '—'}
                      </td>
                      <td className="p-3 text-right text-white">
                        {m.successRate > 0 ? m.turns : '—'}
                      </td>
                      <td className="p-3 text-right text-white">{m.nodesVisited}</td>
                      <td className={`p-3 text-right font-bold ${isOptimal ? 'text-[#00f0ff]' : 'text-white'}`}>
                        {m.execTimeMs}
                      </td>
                      <td className="p-3 text-center text-white">{m.successRate}%</td>
                      <td className={`p-3 text-right font-bold ${isOptimal ? 'text-[#00dbe9]' : 'text-[#b9cacb]'}`}>
                        {m.efficiencyScore.toFixed(1)}
                      </td>
                      <td className="p-3 pr-4 text-center">
                        <span
                          className={`inline-flex items-center justify-center px-2 py-0.5 border rounded-sm text-[9px] font-bold uppercase tracking-wider ${statusBadgeStyle}`}
                        >
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
