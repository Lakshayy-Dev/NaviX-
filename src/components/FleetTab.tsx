import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Plus,
  Radar,
  ShieldCheck,
  Gauge,
} from 'lucide-react';
import { CellType, UnitWorkspace } from '../types';
import { scaleTopologyToDensity } from '../utils/presets';
import { simulateFleetRoutes, FleetUnitSchedule } from '../utils/pathfinding';

interface FleetTabProps {
  units: UnitWorkspace[];
  activeUnit: UnitWorkspace;
  onQuickAddUnit: () => void;
  onAddLog: (text: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export default function FleetTab({
  units,
  activeUnit,
  onQuickAddUnit,
  onAddLog,
}: FleetTabProps) {
  const numRows = activeUnit.gridDensity;
  const numCols = activeUnit.gridDensity;

  const wallKeySet = useMemo(
    () => new Set(activeUnit.walls.map(([r, c]) => `${r},${c}`)),
    [activeUnit.walls]
  );
  const weightKeySet = useMemo(
    () => new Set(activeUnit.weights.map(([r, c]) => `${r},${c}`)),
    [activeUnit.weights]
  );

  // Per-unit endpoint overrides for the shared map (auto-spread so units don't start stacked)
  const [endpointOverrides, setEndpointOverrides] = useState<
    Record<string, { start: [number, number]; goal: [number, number] }>
  >({});
  const [selectedEdit, setSelectedEdit] = useState<{
    unitId: string;
    kind: 'start' | 'goal';
  } | null>(null);

  const [tick, setTick] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [tickSpeed, setTickSpeed] = useState(4); // ticks per second
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const findFreeCell = (
    preferred: [number, number],
    taken: Set<string>
  ): [number, number] => {
    const clamp = (v: number) => Math.max(0, Math.min(numRows - 1, v));
    const pr = clamp(preferred[0]);
    const pc = clamp(preferred[1]);
    if (!wallKeySet.has(`${pr},${pc}`) && !taken.has(`${pr},${pc}`)) {
      return [pr, pc];
    }
    for (let radius = 1; radius < numRows; radius++) {
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          const r = clamp(pr + dr);
          const c = clamp(pc + dc);
          const k = `${r},${c}`;
          if (!wallKeySet.has(k) && !taken.has(k)) return [r, c];
        }
      }
    }
    return [pr, pc];
  };

  // Compute safe distinct start/goal positions for every unit on the shared floor
  const resolvedUnits = useMemo(() => {
    const usedStarts = new Set<string>();
    const usedGoals = new Set<string>();
    return units.map((u, idx) => {
      const override = endpointOverrides[u.id];
      const scaled = scaleTopologyToDensity(
        [],
        override?.start ?? u.start,
        override?.goal ?? u.goal,
        override ? numRows : u.gridDensity,
        numRows
      );

      // Default spread for additional units so they visually cross or take opposite aisles
      let desiredStart = scaled.start;
      let desiredGoal = scaled.goal;
      if (!override && idx > 0) {
        const cornerPresets: [[number, number], [number, number]][] = [
          [[numRows - 5, 4], [4, numCols - 5]],
          [[4, numCols - 5], [numRows - 5, 4]],
          [[Math.floor(numRows / 2), 2], [Math.floor(numRows / 2), numCols - 3]],
          [[2, Math.floor(numCols / 2)], [numRows - 3, Math.floor(numCols / 2)]],
        ];
        const pick = cornerPresets[(idx - 1) % cornerPresets.length];
        desiredStart = pick[0];
        desiredGoal = pick[1];
      }

      const start = findFreeCell(desiredStart, usedStarts);
      usedStarts.add(`${start[0]},${start[1]}`);
      const goal = findFreeCell(desiredGoal, usedGoals);
      usedGoals.add(`${goal[0]},${goal[1]}`);

      return { unit: u, start, goal };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [units, endpointOverrides, numRows, numCols, wallKeySet]);

  const simulation = useMemo(() => {
    const baseGrid = Array.from({ length: numRows }, (_, r) =>
      Array.from({ length: numCols }, (_, c) => {
        let type: CellType = 'empty';
        if (wallKeySet.has(`${r},${c}`)) type = 'wall';
        else if (weightKeySet.has(`${r},${c}`)) type = 'weight';
        return { r, c, type };
      })
    );

    return simulateFleetRoutes(
      resolvedUnits.map((item) => ({
        id: item.unit.id,
        start: item.start,
        goal: item.goal,
        algorithm: item.unit.selectedAlgorithm,
        allowDiagonals: item.unit.allowDiagonals,
        weight: item.unit.weight,
        penalizeTurns: item.unit.penalizeTurns,
      })),
      baseGrid,
      numRows,
      numCols
    );
  }, [resolvedUnits, numRows, numCols, wallKeySet, weightKeySet]);

  const scheduleMap = useMemo(() => {
    const map = new Map<string, FleetUnitSchedule>();
    for (const s of simulation.schedules) map.set(s.id, s);
    return map;
  }, [simulation.schedules]);

  // Reset playback tick whenever topology or units change
  useEffect(() => {
    setIsPlaying(false);
    setTick(0);
  }, [simulation.maxSteps, numRows]);

  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    const intervalMs = Math.max(60, Math.round(1000 / tickSpeed));
    timerRef.current = setInterval(() => {
      setTick((prev) => {
        if (prev >= simulation.maxSteps - 1) {
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPlaying, tickSpeed, simulation.maxSteps]);

  useEffect(() => {
    if (isPlaying && tick >= simulation.maxSteps - 1) {
      setIsPlaying(false);
      onAddLog(
        `Fleet run complete across ${units.length} units (${simulation.totalWaits} wait steps resolved collisions).`,
        'success'
      );
    }
  }, [isPlaying, tick, simulation.maxSteps, simulation.totalWaits, units.length, onAddLog]);

  const handleCellClick = (r: number, c: number) => {
    if (!selectedEdit || wallKeySet.has(`${r},${c}`)) return;
    const item = resolvedUnits.find((ru) => ru.unit.id === selectedEdit.unitId);
    if (!item) return;

    setEndpointOverrides((prev) => ({
      ...prev,
      [selectedEdit.unitId]: {
        start: selectedEdit.kind === 'start' ? [r, c] : item.start,
        goal: selectedEdit.kind === 'goal' ? [r, c] : item.goal,
      },
    }));
    setSelectedEdit(null);
  };

  // Current tick occupancy & trails
  const unitPositions = useMemo(() => {
    const posMap = new Map<
      string,
      { color: string; label: string; waiting: boolean; isGoal: boolean }[]
    >();
    const trailMap = new Map<string, string>();

    resolvedUnits.forEach((item, idx) => {
      const sched = scheduleMap.get(item.unit.id);
      if (!sched) return;
      const limit = Math.min(tick, sched.timeline.length - 1);
      for (let i = 0; i <= limit; i++) {
        const pt = sched.timeline[i];
        trailMap.set(`${pt.r},${pt.c}`, item.unit.accentColor);
      }
      const curr = sched.timeline[limit];
      const key = `${curr.r},${curr.c}`;
      const list = posMap.get(key) ?? [];
      list.push({
        color: item.unit.accentColor,
        label: String(idx + 1),
        waiting: curr.waiting,
        isGoal: sched.found && curr.r === item.goal[0] && curr.c === item.goal[1],
      });
      posMap.set(key, list);
    });

    return { posMap, trailMap };
  }, [resolvedUnits, scheduleMap, tick]);

  const goalMarkerMap = useMemo(() => {
    const map = new Map<string, { color: string; label: string }>();
    resolvedUnits.forEach((item, idx) => {
      map.set(`${item.goal[0]},${item.goal[1]}`, {
        color: item.unit.accentColor,
        label: String(idx + 1),
      });
    });
    return map;
  }, [resolvedUnits]);

  const handlePlayToggle = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (tick >= simulation.maxSteps - 1) setTick(0);
    setIsPlaying(true);
  };

  return (
    <div className="flex flex-col xl:flex-row flex-1 xl:flex-none xl:h-[calc(100vh-4rem)] xl:overflow-hidden min-w-0 min-h-0">
      {/* Shared Fleet Map */}
      <main className="flex-1 min-w-0 relative flex flex-col bg-[#10131a] scanline bg-grid-pattern min-h-[460px] xl:min-h-0">
        <div className="absolute top-4 left-4 right-4 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="bg-[#0b0e14]/90 backdrop-blur-md border border-[#3b494b]/40 rounded-sm px-3 py-1 flex items-center gap-2 pointer-events-auto">
            <Radar className="w-3.5 h-3.5 text-[#00dbe9]" />
            <span className="font-mono text-xs text-[#b9cacb]">
              FLEET_SIM · TICK <strong className="text-white">{tick}</strong>/{Math.max(0, simulation.maxSteps - 1)}
            </span>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            <span className="bg-[#0b0e14]/90 border border-[#3b494b]/40 rounded-sm px-2.5 py-1 font-mono text-[10px] text-[#b9cacb] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#2ae500]" />
              Collisions Avoided: <strong className="text-amber-300">{simulation.totalWaits}</strong>
            </span>
            {selectedEdit && (
              <span className="bg-amber-500/20 border border-amber-400 rounded-sm px-2.5 py-1 font-mono text-[10px] text-amber-200">
                Click grid to place {selectedEdit.kind.toUpperCase()}
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-auto no-scrollbar flex items-center justify-center p-4 pt-14 pb-6 select-none">
          <div className="relative bg-[#1d2026]/90 border border-[#3b494b]/50 p-1 shadow-[0_0_40px_rgba(0,0,0,0.6)] shrink-0">
            <div
              className="grid gap-[1px] bg-[#3b494b]/20"
              style={{
                gridTemplateColumns: `repeat(${numCols}, 18px)`,
                gridTemplateRows: `repeat(${numRows}, 18px)`,
              }}
            >
              {Array.from({ length: numRows }).map((_, r) =>
                Array.from({ length: numCols }).map((_, c) => {
                  const key = `${r},${c}`;
                  const isWall = wallKeySet.has(key);
                  const isWeighted = weightKeySet.has(key);
                  const trailColor = unitPositions.trailMap.get(key);
                  const activeHere = unitPositions.posMap.get(key);
                  const goalHere = goalMarkerMap.get(key);

                  let cellClass = 'bg-[#1d2026]';
                  if (isWall) cellClass = 'cell-wall';
                  else if (isWeighted) cellClass = 'cell-weight';

                  return (
                    <div
                      key={`${r}-${c}`}
                      onClick={() => handleCellClick(r, c)}
                      className={`w-[18px] h-[18px] border border-[#3b494b]/20 relative flex items-center justify-center ${cellClass} ${
                        selectedEdit && !isWall ? 'cursor-crosshair hover:border-amber-400' : ''
                      }`}
                      style={
                        !isWall && trailColor && !activeHere
                          ? { backgroundColor: `${trailColor}2b` }
                          : undefined
                      }
                    >
                      {goalHere && !activeHere && (
                        <span
                          className="w-2.5 h-2.5 rounded-sm border"
                          style={{
                            borderColor: goalHere.color,
                            backgroundColor: `${goalHere.color}33`,
                          }}
                        />
                      )}

                      {activeHere && activeHere.length > 0 && (
                        <span
                          className={`w-4 h-4 rounded-full text-[9px] font-mono font-bold text-[#0b0e14] flex items-center justify-center leading-none ${
                            activeHere[0].waiting ? 'ring-2 ring-amber-400 animate-pulse' : ''
                          }`}
                          style={{
                            backgroundColor: activeHere[0].color,
                            boxShadow: `0 0 10px ${activeHere[0].color}`,
                          }}
                          title={activeHere[0].waiting ? 'WAITING (collision avoidance)' : `Unit ${activeHere[0].label}`}
                        >
                          {activeHere[0].label}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Playback Controls */}
        <div className="min-h-16 py-2 bg-[#0b0e14]/90 backdrop-blur-md border-t border-[#3b494b]/30 w-full flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 shrink-0 z-20">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePlayToggle}
              className="w-10 h-10 rounded-sm bg-[#00f0ff] text-[#00363a] flex items-center justify-center hover:bg-[#dbfcff] transition-all shadow-[0_0_15px_rgba(0,240,255,0.4)]"
              title={isPlaying ? 'Pause Fleet' : 'Run Fleet'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            <button
              onClick={() => {
                setIsPlaying(false);
                setTick((prev) => Math.min(prev + 1, simulation.maxSteps - 1));
              }}
              disabled={isPlaying || tick >= simulation.maxSteps - 1}
              className="w-8 h-8 rounded-sm border border-[#3b494b] text-[#b9cacb] flex items-center justify-center hover:bg-[#32353c] hover:text-white disabled:opacity-30"
              title="Step 1 tick"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setIsPlaying(false);
                setTick(0);
              }}
              className="w-8 h-8 rounded-sm border border-[#3b494b] text-[#b9cacb] flex items-center justify-center hover:bg-[#32353c] hover:text-white"
              title="Reset ticks"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-3 flex-1 min-w-[140px] max-w-sm">
            <Gauge className="w-4 h-4 text-[#b9cacb] shrink-0" />
            <input
              type="range"
              min="1"
              max="15"
              value={tickSpeed}
              onChange={(e) => setTickSpeed(parseInt(e.target.value, 10))}
              className="w-full h-1 bg-[#32353c] rounded-full appearance-none cursor-pointer"
            />
            <span className="font-mono text-xs text-[#b9cacb] w-14 text-right">{tickSpeed} t/s</span>
          </div>

          <div className="font-mono text-[10px] text-[#849495]">
            Floor: [{activeUnit.name}] ({numRows}×{numCols})
          </div>
        </div>
      </main>

      {/* Right Panel: Fleet Roster & Collision Status */}
      <aside className="w-full xl:w-96 shrink-0 flex flex-col bg-[#0b0e14]/50 border-t xl:border-t-0 xl:border-l border-[#3b494b]/30 z-20 xl:h-full min-h-0 p-4 gap-4 xl:overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#3b494b]/30 pb-2 shrink-0">
          <div>
            <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#00dbe9]">
              Fleet Scheduler ({units.length})
            </h2>
            <p className="font-mono text-[9px] text-[#849495] mt-0.5">
              Priority wait-in-place prevents cell &amp; head-on collisions.
            </p>
          </div>
          <button
            onClick={onQuickAddUnit}
            className="flex items-center gap-1 px-2.5 py-1 rounded-sm bg-[#00dbe9]/15 border border-[#00dbe9]/60 text-[#00dbe9] font-mono text-[10px] font-bold uppercase hover:bg-[#00dbe9] hover:text-[#002022] transition-colors shrink-0"
          >
            <Plus className="w-3 h-3" />
            Unit
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-1">
          {resolvedUnits.map((item, idx) => {
            const sched = scheduleMap.get(item.unit.id);
            const currPt = sched ? sched.timeline[Math.min(tick, sched.timeline.length - 1)] : null;
            const arrived =
              sched?.found && currPt && currPt.r === item.goal[0] && currPt.c === item.goal[1];
            const waitingNow = Boolean(currPt?.waiting);

            return (
              <div
                key={item.unit.id}
                className="bg-[#1d2026]/50 border border-[#3b494b]/40 rounded-sm p-3 space-y-2.5"
                style={{ borderLeftColor: item.unit.accentColor, borderLeftWidth: '3px' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-5 h-5 rounded-full font-mono text-[10px] font-bold text-[#0b0e14] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: item.unit.accentColor }}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <span className="block font-mono text-xs font-bold text-white truncate">
                        [{item.unit.name}]
                      </span>
                      <span className="block font-mono text-[9px] text-[#849495]">
                        {item.unit.selectedAlgorithm.toUpperCase()} · Priority #{idx + 1}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                      !sched?.found
                        ? 'border-red-500/50 text-red-400 bg-red-500/10'
                        : waitingNow
                          ? 'border-amber-400/60 text-amber-300 bg-amber-500/10'
                          : arrived
                            ? 'border-green-500/50 text-green-400 bg-green-500/10'
                            : 'border-[#3b494b] text-[#b9cacb] bg-[#0b0e14]'
                    }`}
                  >
                    {!sched?.found ? 'BLOCKED' : waitingNow ? 'WAITING' : arrived ? 'ARRIVED' : 'MOVING'}
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-1.5 font-mono text-[9px] text-center">
                  <div className="bg-[#0b0e14]/70 rounded p-1.5">
                    <span className="block text-[#849495]">DIST</span>
                    <span className="text-white font-bold">{sched?.rawPathLength ?? 0}</span>
                  </div>
                  <div className="bg-[#0b0e14]/70 rounded p-1.5">
                    <span className="block text-[#849495]">COST</span>
                    <span className="text-white font-bold">{sched?.pathCost ?? 0}</span>
                  </div>
                  <div className="bg-[#0b0e14]/70 rounded p-1.5">
                    <span className="block text-[#849495]">TURNS</span>
                    <span className="text-white font-bold">{sched?.turns ?? 0}</span>
                  </div>
                  <div className="bg-[#0b0e14]/70 rounded p-1.5">
                    <span className="block text-[#849495]">WAITS</span>
                    <span className="text-amber-300 font-bold">{sched?.waitSteps ?? 0}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-[9px] font-mono">
                  <button
                    onClick={() => setSelectedEdit({ unitId: item.unit.id, kind: 'start' })}
                    className="flex-1 py-1 px-2 rounded-sm border border-[#3b494b] text-[#b9cacb] hover:border-[#2ae500] hover:text-[#2ae500] transition-colors"
                  >
                    Start [{item.start[0]},{item.start[1]}]
                  </button>
                  <button
                    onClick={() => setSelectedEdit({ unitId: item.unit.id, kind: 'goal' })}
                    className="flex-1 py-1 px-2 rounded-sm border border-[#3b494b] text-[#b9cacb] hover:border-[#ffb4ab] hover:text-[#ffb4ab] transition-colors"
                  >
                    Goal [{item.goal[0]},{item.goal[1]}]
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </aside>
    </div>
  );
}
