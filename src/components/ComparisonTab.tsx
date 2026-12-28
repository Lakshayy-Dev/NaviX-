import { useEffect, useState, useRef, useCallback } from 'react';
import { Download, RefreshCw, Award, Route, Network, CheckCircle2, AlertTriangle } from 'lucide-react';
import { AlgorithmMetrics, LogEntry } from '../types';
import { runPathfinder, runRRTBenchmark } from '../utils/pathfinding';

interface ComparisonTabProps {
  gridDensity: number;
  allowDiagonals: boolean;
  weight: number;
  walls: [number, number][];
  start: [number, number];
  goal: [number, number];
  onAddLog: (text: string, type?: LogEntry['type']) => void;
}

export default function ComparisonTab({
  gridDensity,
  allowDiagonals,
  weight,
  walls,
  start,
  goal,
  onAddLog,
}: ComparisonTabProps) {
  const [metricsList, setMetricsList] = useState<AlgorithmMetrics[]>([]);
  const [runningBenchmark, setRunningBenchmark] = useState<boolean>(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

    const gridRepresentation = Array.from({ length: numRows }, (_, r) =>
      Array.from({ length: numCols }, (_, c) => {
        let type: 'empty' | 'wall' | 'start' | 'goal' = 'empty';
        if (r === start[0] && c === start[1]) type = 'start';
        else if (r === goal[0] && c === goal[1]) type = 'goal';
        else if (wallKeySet.has(`${r},${c}`)) type = 'wall';
        return { r, c, type };
      })
    );

    const astarRes = runPathfinder('astar', gridRepresentation, start, goal, allowDiagonals, weight, numRows, numCols);
    const dijkstraRes = runPathfinder('dijkstra', gridRepresentation, start, goal, allowDiagonals, weight, numRows, numCols);
    const bfsRes = runPathfinder('bfs', gridRepresentation, start, goal, allowDiagonals, weight, numRows, numCols);
    const dfsRes = runPathfinder('dfs', gridRepresentation, start, goal, allowDiagonals, weight, numRows, numCols);
    const rrtRes = runRRTBenchmark(gridRepresentation, start, goal, numRows, numCols, 5);

    const astarLen = astarRes.found ? astarRes.path.length + 1 : 0;
    const dijkstraLen = dijkstraRes.found ? dijkstraRes.path.length + 1 : 0;
    const bfsLen = bfsRes.found ? bfsRes.path.length + 1 : 0;
    const dfsLen = dfsRes.found ? dfsRes.path.length + 1 : 0;

    // Best baseline path length among deterministic algorithms that found a path
    const validLengths = [astarLen, dijkstraLen, bfsLen, dfsLen, rrtRes.pathLength].filter((l) => l > 0);
    const bestPathLen = validLengths.length > 0 ? Math.min(...validLengths) : 0;

    // Honest composite score in [0, 100]: 45% optimality, 35% exploration efficiency, 20% success rate
    const computeScore = (
      pathLen: number,
      visitedCount: number,
      successRate: number,
      found: boolean
    ): number => {
      if (!found || successRate === 0) return 0;
      const optRatio = pathLen > 0 && bestPathLen > 0 ? Math.min(1, bestPathLen / pathLen) : 1;
      const exploreEfficiency = Math.max(0, 1 - visitedCount / totalCells);
      const raw = optRatio * 45 + exploreEfficiency * 35 + (successRate / 100) * 20;
      return Number(Math.max(0, Math.min(100, raw)).toFixed(1));
    };

    const rawMetrics: Omit<AlgorithmMetrics, 'status'>[] = [
      {
        name: 'A* Search Optimizer',
        type: 'astar',
        pathLength: astarLen,
        nodesVisited: astarRes.visited.length,
        execTimeMs: astarRes.timeMs,
        successRate: astarRes.found ? 100 : 0,
        efficiencyScore: computeScore(astarLen, astarRes.visited.length, astarRes.found ? 100 : 0, astarRes.found),
      },
      {
        name: "Dijkstra's Shortest Path",
        type: 'dijkstra',
        pathLength: dijkstraLen,
        nodesVisited: dijkstraRes.visited.length,
        execTimeMs: dijkstraRes.timeMs,
        successRate: dijkstraRes.found ? 100 : 0,
        efficiencyScore: computeScore(dijkstraLen, dijkstraRes.visited.length, dijkstraRes.found ? 100 : 0, dijkstraRes.found),
      },
      {
        name: 'Breadth-First Explorer',
        type: 'bfs',
        pathLength: bfsLen,
        nodesVisited: bfsRes.visited.length,
        execTimeMs: bfsRes.timeMs,
        successRate: bfsRes.found ? 100 : 0,
        efficiencyScore: computeScore(bfsLen, bfsRes.visited.length, bfsRes.found ? 100 : 0, bfsRes.found),
      },
      {
        name: 'Depth-First Pathfinder',
        type: 'dfs',
        pathLength: dfsLen,
        nodesVisited: dfsRes.visited.length,
        execTimeMs: dfsRes.timeMs,
        successRate: dfsRes.found ? 100 : 0,
        efficiencyScore: computeScore(dfsLen, dfsRes.visited.length, dfsRes.found ? 100 : 0, dfsRes.found),
      },
      {
        name: 'RRT (Rapidly-exploring Tree)',
        type: 'rrt',
        pathLength: rrtRes.pathLength,
        nodesVisited: rrtRes.nodesVisited,
        execTimeMs: rrtRes.timeMs,
        successRate: rrtRes.successRate,
        efficiencyScore: computeScore(rrtRes.pathLength, rrtRes.nodesVisited, rrtRes.successRate, rrtRes.found),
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
      setRunningBenchmark(false);
      timerRef.current = null;
      onAddLog('Pathfinding performance benchmark calculated across active grid topology.', 'success');
    }, 250);
  }, [gridDensity, allowDiagonals, weight, walls, start, goal, onAddLog]);

  useEffect(() => {
    calculateBenchmark();
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [calculateBenchmark]);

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
    let csvContent = 'Algorithm,Path Length (cells),Nodes Visited,Exec Time (ms),Success Rate,Efficiency Score,Status\n';
    metricsList.forEach((m) => {
      csvContent += `"${m.name}",${m.pathLength},${m.nodesVisited},${m.execTimeMs},${m.successRate}%,${m.efficiencyScore},${m.status}\n`;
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
        {/* Page Header */}
        <header className="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4 border-b border-[#3b494b]/30 pb-4">
          <div>
            <h1 className="font-sans text-2xl font-bold text-white">Algorithm Comparison</h1>
            <p className="font-sans text-xs text-[#b9cacb]/80 mt-1">
              Live benchmarks on the active {gridDensity}×{gridDensity} grid topology (5-trial average for RRT).
            </p>
          </div>
          <div className="flex gap-2">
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
              <RefreshCw className={`w-3.5 h-3.5 ${runningBenchmark ? 'animate-spin' : ''}`} /> Run Benchmark
            </button>
          </div>
        </header>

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
                  {bestAlgo.type === 'astar' && 'A* delivers the strongest balance of path optimality and node efficiency by steering exploration with a distance heuristic.'}
                  {bestAlgo.type === 'rrt' && 'RRT reached the goal by expanding a randomized tree quickly across the active free space.'}
                  {bestAlgo.type === 'dijkstra' && "Dijkstra's algorithm guarantees the shortest path without relying on heuristics."}
                  {bestAlgo.type === 'bfs' && 'Breadth-First Search guarantees the fewest-step corridor across unweighted cells.'}
                  {bestAlgo.type === 'dfs' && 'Depth-First Search located a valid path quickly in this layout, though without shortest-path guarantees.'}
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
                <h2 className="font-sans text-base font-bold text-red-300">
                  No Valid Corridor Found
                </h2>
                <p className="font-sans text-xs text-[#b9cacb]/80 mt-0.5">
                  None of the algorithms could connect start [{start[0]}, {start[1]}] to goal [{goal[0]}, {goal[1]}]. Clear obstructing walls in the Simulator or load a preset.
                </p>
              </div>
            </section>
          )
        )}

        {/* Charts Bento Grid */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: Execution Time */}
          <div className="bg-[#1d2026]/30 border border-[#3b494b]/20 rounded-xl p-5 backdrop-blur-md flex flex-col relative overflow-hidden">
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
                  <div key={m.type} className="flex flex-col items-center justify-end w-full group relative z-10 h-full">
                    <span className="font-mono text-[9px] text-[#b9cacb]/80 mb-1">
                      {m.execTimeMs}ms
                    </span>
                    <div
                      className={`w-full max-w-[32px] border rounded-t-sm transition-all duration-300 ${
                        m.type === bestAlgo?.type
                          ? 'bg-[#00dbe9]/85 border-[#00dbe9] shadow-[0_0_12px_rgba(0,219,233,0.4)] group-hover:bg-[#00f0ff]'
                          : 'bg-[#32353c]/85 border-[#3b494b] group-hover:bg-[#849495]'
                      }`}
                      style={{ height: `${heightPercentage}%` }}
                    />
                    <div className="mt-2 font-mono text-[10px] text-[#b9cacb]/80 group-hover:text-[#00dbe9] uppercase transition-colors">
                      {m.type.substring(0, 3)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chart 2: Computational Load */}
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
                  Scores combine path optimality (45%), exploration efficiency (35%), and success rate (20%), clamped between 0 and 100.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Data Table */}
        <section className="bg-[#0b0e14]/80 backdrop-blur-md border border-[#3b494b]/30 rounded-xl overflow-hidden flex flex-col">
          <div className="px-4 py-2.5 border-b border-[#3b494b]/30 bg-[#32353c]/20 flex justify-between items-center">
            <h3 className="font-mono text-xs font-bold text-white uppercase">[COMPREHENSIVE_READOUTS]</h3>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2ff801] animate-pulse" />
              <span className="font-mono text-[9px] text-[#b9cacb] uppercase tracking-wider">Live Telemetry Linked</span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-[#32353c]/40 border-b border-[#3b494b]/40 font-mono text-[10px] text-[#849495] uppercase tracking-wider">
                  <th className="p-3 pl-4">Algorithm</th>
                  <th className="p-3 text-right">Path Length (cells)</th>
                  <th className="p-3 text-right">Nodes Visited</th>
                  <th className="p-3 text-right">Exec Time (ms)</th>
                  <th className="p-3 text-center">Success Rate</th>
                  <th className="p-3 text-right">Efficiency Score</th>
                  <th className="p-3 pr-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="font-mono text-xs">
                {metricsList.map((m) => {
                  const isOptimal = m.status === 'OPTIMAL';
                  const isFastest = m.status === 'FASTEST';

                  let statusBadgeStyle = 'bg-[#32353c] border-[#3b494b] text-[#b9cacb]';
                  if (isOptimal) {
                    statusBadgeStyle = 'bg-[#00f0ff]/10 border-[#00dbe9]/50 text-[#00dbe9]';
                  } else if (isFastest) {
                    statusBadgeStyle = 'bg-[#2ae500]/10 border-[#2ff801]/50 text-[#2ae500]';
                  } else if (m.status === 'INEFFICIENT') {
                    statusBadgeStyle = 'bg-[#93000a]/20 border-red-500/50 text-red-400';
                  } else if (m.status === 'SUBOPTIMAL') {
                    statusBadgeStyle = 'bg-amber-500/10 border-amber-400/50 text-amber-300';
                  }

                  return (
                    <tr
                      key={m.type}
                      className={`border-b border-[#3b494b]/20 transition-colors ${
                        isOptimal ? 'bg-[#00f0ff]/5' : ''
                      }`}
                    >
                      <td className="p-3 pl-4 font-semibold text-[#dbfcff]">{m.name}</td>
                      <td className="p-3 text-right text-white">
                        {m.successRate > 0 ? (m.pathLength > 0 ? m.pathLength.toFixed(1) : '0.0') : 'No Path'}
                      </td>
                      <td className="p-3 text-right text-white">{m.nodesVisited}</td>
                      <td className={`p-3 text-right font-bold ${isOptimal ? 'text-[#00f0ff]' : 'text-white'}`}>
                        {m.execTimeMs} ms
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
