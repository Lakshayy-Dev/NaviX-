import { useState, useEffect, useRef, useMemo } from 'react';
import {
  GitFork,
  Sliders,
  Eraser,
  PenTool,
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Gauge,
  TrendingUp,
  Terminal,
  Trash2,
  Grid,
  Undo2,
  Redo2,
  Shuffle,
  AlertTriangle,
  Pin,
  PinOff,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import {
  AlgorithmType,
  CellType,
  DrawMode,
  MazeType,
  SidebarMode,
  TelemetryData,
  LogEntry,
} from '../types';
import { runPathfinder, TERRAIN_WEIGHT_COST } from '../utils/pathfinding';

interface SimulatorTabProps {
  unitId: string;
  unitName: string;
  unitColor: string;
  gridDensity: number;
  allowDiagonals: boolean;
  setAllowDiagonals: (b: boolean) => void;
  penalizeTurns: boolean;
  setPenalizeTurns: (b: boolean) => void;
  weight: number;
  setWeight: (w: number) => void;
  speed: number;
  setSpeed: (s: number) => void;
  selectedAlgorithm: AlgorithmType;
  setSelectedAlgorithm: (a: AlgorithmType) => void;
  walls: [number, number][];
  setWalls: (w: [number, number][]) => void;
  weights: [number, number][];
  setWeights: (w: [number, number][]) => void;
  start: [number, number];
  setStart: (s: [number, number]) => void;
  goal: [number, number];
  setGoal: (g: [number, number]) => void;
  onGenerateMaze: (type: MazeType) => void;
  onCommitHistory: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onAddLog: (text: string, type?: LogEntry['type']) => void;
  logs: LogEntry[];
  onClearLogs: () => void;
  controlsMode: SidebarMode;
  onChangeControlsMode: (mode: SidebarMode) => void;
  telemetryMode: SidebarMode;
  onChangeTelemetryMode: (mode: SidebarMode) => void;
}

export default function SimulatorTab({
  unitId,
  unitName,
  unitColor,
  gridDensity,
  allowDiagonals,
  setAllowDiagonals,
  penalizeTurns,
  setPenalizeTurns,
  weight,
  setWeight,
  speed,
  setSpeed,
  selectedAlgorithm,
  setSelectedAlgorithm,
  walls,
  setWalls,
  weights,
  setWeights,
  start,
  setGoal,
  setStart,
  goal,
  onGenerateMaze,
  onCommitHistory,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onAddLog,
  logs,
  onClearLogs,
  controlsMode,
  onChangeControlsMode,
  telemetryMode,
  onChangeTelemetryMode,
}: SimulatorTabProps) {
  const [drawMode, setDrawMode] = useState<DrawMode>('wall');
  const [selectedMaze, setSelectedMaze] = useState<MazeType>('backtracker');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [controlsHovered, setControlsHovered] = useState<boolean>(false);
  const [telemetryHovered, setTelemetryHovered] = useState<boolean>(false);
  const isPointerDownRef = useRef<boolean>(false);
  const lastPaintedCellRef = useRef<string>('');
  const controlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const telemetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
      if (telemetryTimerRef.current) clearTimeout(telemetryTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (controlsMode !== 'autohide') setControlsHovered(false);
  }, [controlsMode]);

  useEffect(() => {
    if (telemetryMode !== 'autohide') setTelemetryHovered(false);
  }, [telemetryMode]);

  const enterControls = () => {
    if (controlsMode !== 'autohide') return;
    if (controlsTimerRef.current) {
      clearTimeout(controlsTimerRef.current);
      controlsTimerRef.current = null;
    }
    setControlsHovered(true);
  };

  const leaveControls = () => {
    if (controlsMode !== 'autohide') return;
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = setTimeout(() => setControlsHovered(false), 220);
  };

  const enterTelemetry = () => {
    if (telemetryMode !== 'autohide') return;
    if (telemetryTimerRef.current) {
      clearTimeout(telemetryTimerRef.current);
      telemetryTimerRef.current = null;
    }
    setTelemetryHovered(true);
  };

  const leaveTelemetry = () => {
    if (telemetryMode !== 'autohide') return;
    if (telemetryTimerRef.current) clearTimeout(telemetryTimerRef.current);
    telemetryTimerRef.current = setTimeout(() => setTelemetryHovered(false), 220);
  };

  // Animation state
  const [visitedVisualList, setVisitedVisualList] = useState<{ r: number; c: number }[]>([]);
  const [animateIndex, setAnimateIndex] = useState<number>(0);
  const [showPath, setShowPath] = useState<boolean>(false);
  const [solvedPath, setSolvedPath] = useState<{ r: number; c: number }[]>([]);
  const [pathFound, setPathFound] = useState<boolean>(false);
  const [simTimeMs, setSimTimeMs] = useState<number>(0);
  const [pathTurns, setPathTurns] = useState<number>(0);
  const [pathCost, setPathCost] = useState<number>(0);

  const animationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const finishedLoggedRef = useRef<boolean>(false);

  const numRows = gridDensity;
  const numCols = gridDensity;

  const wallKeySet = useMemo(() => new Set(walls.map(([r, c]) => `${r},${c}`)), [walls]);
  const weightKeySet = useMemo(() => new Set(weights.map(([r, c]) => `${r},${c}`)), [weights]);

  const visitedKeySet = useMemo(() => {
    const set = new Set<string>();
    const limit = Math.min(animateIndex, visitedVisualList.length);
    for (let i = 0; i < limit; i++) {
      const node = visitedVisualList[i];
      set.add(`${node.r},${node.c}`);
    }
    return set;
  }, [visitedVisualList, animateIndex]);

  const pathKeySet = useMemo(() => {
    if (!showPath) return new Set<string>();
    return new Set(solvedPath.map((node) => `${node.r},${node.c}`));
  }, [showPath, solvedPath]);

  const stopTimer = () => {
    if (animationIntervalRef.current) {
      clearInterval(animationIntervalRef.current);
      animationIntervalRef.current = null;
    }
  };

  const resetAnimationStates = () => {
    stopTimer();
    setIsPlaying(false);
    setIsPaused(false);
    setVisitedVisualList([]);
    setAnimateIndex(0);
    setShowPath(false);
    setSolvedPath([]);
    setPathFound(false);
    setPathTurns(0);
    setPathCost(0);
    finishedLoggedRef.current = false;
  };

  // Release pointer state globally
  useEffect(() => {
    const handleGlobalPointerUp = () => {
      isPointerDownRef.current = false;
      lastPaintedCellRef.current = '';
    };
    window.addEventListener('pointerup', handleGlobalPointerUp);
    window.addEventListener('pointercancel', handleGlobalPointerUp);
    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerUp);
      window.removeEventListener('pointercancel', handleGlobalPointerUp);
    };
  }, []);

  // Reset visualization when unit or grid/algorithm parameters change
  useEffect(() => {
    resetAnimationStates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitId, gridDensity, selectedAlgorithm, allowDiagonals, penalizeTurns, weight, walls, weights, start, goal]);

  let telemetryStatus: TelemetryData['status'] = 'IDLE';
  if (isPlaying) {
    telemetryStatus = 'PATHING';
  } else if (showPath) {
    telemetryStatus = pathFound ? 'FINISHED' : 'NO_PATH';
  }

  const computeAndPrepareSimulation = () => {
    if (
      start[0] < 0 || start[0] >= numRows ||
      start[1] < 0 || start[1] >= numCols ||
      goal[0] < 0 || goal[0] >= numRows ||
      goal[1] < 0 || goal[1] >= numCols
    ) {
      onAddLog('Start or goal coordinates are out of grid bounds. Adjusting to safe positions.', 'error');
      setStart([1, 1]);
      setGoal([numRows - 2, numCols - 2]);
      return null;
    }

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

    return runPathfinder(
      selectedAlgorithm,
      gridRepresentation,
      start,
      goal,
      allowDiagonals,
      weight,
      numRows,
      numCols,
      { penalizeTurns }
    );
  };

  const startSimulation = () => {
    resetAnimationStates();
    onAddLog(`Starting pathfinding solver: ${selectedAlgorithm.toUpperCase()}...`, 'info');

    const result = computeAndPrepareSimulation();
    if (!result) return;

    setVisitedVisualList(result.visited);
    setSolvedPath(result.path);
    setPathFound(result.found);
    setSimTimeMs(result.timeMs);
    setPathTurns(result.turns);
    setPathCost(result.pathCost);

    if (result.visited.length === 0) {
      setShowPath(true);
      finishedLoggedRef.current = true;
      if (result.found) {
        onAddLog(`Solver complete in ${result.timeMs}ms. Start and goal occupy the same node.`, 'success');
      } else {
        onAddLog('Target route unattainable. No valid traversable corridor found.', 'error');
      }
      return;
    }

    setIsPlaying(true);
    setIsPaused(false);
    onAddLog(`Calculation complete in ${result.timeMs}ms. Commencing stepped playback...`, 'success');
  };

  const handlePlayPauseToggle = () => {
    if (isPlaying) {
      stopTimer();
      setIsPlaying(false);
      setIsPaused(true);
      return;
    }
    if (isPaused && animateIndex < visitedVisualList.length) {
      setIsPaused(false);
      setIsPlaying(true);
      return;
    }
    startSimulation();
  };

  const handleStepForward = () => {
    if (isPlaying) return;

    if (visitedVisualList.length === 0 && !showPath) {
      const result = computeAndPrepareSimulation();
      if (!result) return;
      setVisitedVisualList(result.visited);
      setSolvedPath(result.path);
      setPathFound(result.found);
      setSimTimeMs(result.timeMs);
      setPathTurns(result.turns);
      setPathCost(result.pathCost);
      setIsPaused(true);
      finishedLoggedRef.current = false;
      if (result.visited.length === 0) {
        setShowPath(true);
      } else {
        setAnimateIndex(1);
      }
      return;
    }

    if (animateIndex < visitedVisualList.length) {
      setIsPaused(true);
      setAnimateIndex((prev) => Math.min(prev + 1, visitedVisualList.length));
    }
  };

  // Drive playback timer
  useEffect(() => {
    if (!isPlaying) {
      stopTimer();
      return;
    }
    const delay = Math.max(4, Math.round(300 - (speed / 100) * 296));
    animationIntervalRef.current = setInterval(() => {
      setAnimateIndex((prev) => (prev >= visitedVisualList.length ? prev : prev + 1));
    }, delay);
    return stopTimer;
  }, [isPlaying, visitedVisualList.length, speed]);

  // Handle animation completion outside updater
  useEffect(() => {
    if (
      visitedVisualList.length > 0 &&
      animateIndex >= visitedVisualList.length &&
      !finishedLoggedRef.current
    ) {
      stopTimer();
      setIsPlaying(false);
      setIsPaused(false);
      setShowPath(true);
      finishedLoggedRef.current = true;

      if (pathFound) {
        onAddLog(
          `Route locked: ${solvedPath.length + 1} nodes, cost ${pathCost}, ${pathTurns} turns.`,
          'success'
        );
      } else {
        onAddLog(
          'Target route unattainable. Obstruction density leaves no valid traversable corridor.',
          'error'
        );
      }
    }
  }, [animateIndex, visitedVisualList.length, pathFound, solvedPath.length, pathCost, pathTurns, onAddLog]);

  // Keyboard shortcuts (Space, S, R, Ctrl+Z, Ctrl+Y / Ctrl+Shift+Z)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          if (canRedo) onRedo();
        } else if (canUndo) {
          onUndo();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        if (canRedo) onRedo();
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        handlePlayPauseToggle();
      } else if (e.key.toLowerCase() === 's' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        handleStepForward();
      } else if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        resetAnimationStates();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const handleCellInteraction = (r: number, c: number) => {
    if ((r === start[0] && c === start[1]) || (r === goal[0] && c === goal[1])) return;
    const key = `${r},${c}`;

    if (drawMode === 'wall') {
      if (!wallKeySet.has(key)) {
        setWalls([...walls, [r, c]]);
      }
      if (weightKeySet.has(key)) {
        setWeights(weights.filter(([wr, wc]) => !(wr === r && wc === c)));
      }
    } else if (drawMode === 'weight') {
      if (!weightKeySet.has(key)) {
        setWeights([...weights, [r, c]]);
      }
      if (wallKeySet.has(key)) {
        setWalls(walls.filter(([wr, wc]) => !(wr === r && wc === c)));
      }
    } else if (drawMode === 'erase') {
      if (wallKeySet.has(key)) {
        setWalls(walls.filter(([wr, wc]) => !(wr === r && wc === c)));
      }
      if (weightKeySet.has(key)) {
        setWeights(weights.filter(([wr, wc]) => !(wr === r && wc === c)));
      }
    } else if (drawMode === 'start') {
      setStart([r, c]);
      onAddLog(`Telemetry updated: Start coordinates set to [${r}, ${c}]`, 'info');
      setDrawMode('wall');
    } else if (drawMode === 'goal') {
      setGoal([r, c]);
      onAddLog(`Telemetry updated: Goal coordinates set to [${r}, ${c}]`, 'info');
      setDrawMode('wall');
    }
  };

  const handlePointerMoveOnGrid = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current) return;
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    if (!el) return;
    const rowAttr = el.dataset.row;
    const colAttr = el.dataset.col;
    if (rowAttr === undefined || colAttr === undefined) return;
    const k = `${rowAttr},${colAttr}`;
    if (k === lastPaintedCellRef.current) return;
    lastPaintedCellRef.current = k;
    handleCellInteraction(Number(rowAttr), Number(colAttr));
  };

  const handleClearBoard = () => {
    onCommitHistory();
    setWalls([]);
    setWeights([]);
    resetAnimationStates();
    onAddLog('Simulator grid cleared of all walls and slow zones.', 'warning');
  };

  const ledColorClass =
    telemetryStatus === 'PATHING'
      ? 'bg-yellow-400 animate-pulse shadow-[0_0_8px_yellow]'
      : telemetryStatus === 'FINISHED'
        ? 'bg-green-500 shadow-[0_0_8px_#5f5]'
        : telemetryStatus === 'NO_PATH'
          ? 'bg-red-500 shadow-[0_0_8px_#f55]'
          : 'bg-[#2ae500] pulse-led';

  const statusTextClass =
    telemetryStatus === 'PATHING'
      ? 'text-yellow-400'
      : telemetryStatus === 'FINISHED'
        ? 'text-green-400'
        : telemetryStatus === 'NO_PATH'
          ? 'text-red-400'
          : 'text-white';

  const canResume = isPaused && animateIndex < visitedVisualList.length;

  return (
    <div className="relative flex flex-col xl:flex-row flex-1 xl:flex-none xl:h-[calc(100vh-4rem)] xl:overflow-hidden min-w-0 min-h-0">
      {/* Desktop Auto-Hide Edge Zone: Left Controls */}
      {controlsMode === 'autohide' && !controlsHovered && (
        <div
          className="hidden xl:flex absolute left-0 top-0 bottom-0 w-3.5 z-30 items-center justify-start group cursor-pointer"
          onMouseEnter={enterControls}
          title="Hover to reveal Controls"
        >
          <div className="w-1 h-16 rounded-r-full bg-[#00dbe9]/45 group-hover:bg-[#00f0ff] group-hover:w-1.5 transition-all shadow-[0_0_8px_rgba(0,219,233,0.4)]" />
        </div>
      )}

      {/* LEFT SIDEBAR: Controls */}
      <aside
        onMouseEnter={enterControls}
        onMouseLeave={leaveControls}
        className={`w-full xl:w-72 shrink-0 flex flex-col border-b xl:border-b-0 xl:border-r border-[#3b494b]/30 xl:h-full xl:overflow-y-auto transition-transform duration-200 ${
          controlsMode === 'hidden'
            ? 'hidden'
            : controlsMode === 'autohide'
              ? `xl:absolute xl:left-0 xl:top-0 xl:bottom-0 xl:z-30 bg-[#0b0e14]/95 backdrop-blur-2xl ${
                  controlsHovered
                    ? 'xl:translate-x-0 xl:shadow-[12px_0_40px_rgba(0,0,0,0.65)]'
                    : 'xl:-translate-x-full hidden xl:flex'
                }`
              : 'bg-[#0b0e14]/50 z-20'
        }`}
      >
        <div className="p-4 flex flex-col gap-5">
          {/* Controls Panel Bar (Desktop Pin / Hide) */}
          <div className="hidden xl:flex items-center justify-between -mb-2 pb-2 border-b border-[#3b494b]/20">
            <span className="font-mono text-[9px] uppercase tracking-wider text-[#849495]">
              {controlsMode === 'autohide' ? 'Auto-Hide On' : 'Controls Panel'}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  onChangeControlsMode(controlsMode === 'autohide' ? 'open' : 'autohide')
                }
                title={
                  controlsMode === 'autohide'
                    ? 'Pin controls open'
                    : 'Auto-hide controls (hover left edge to reveal)'
                }
                className={`p-1 rounded-sm transition-colors ${
                  controlsMode === 'autohide'
                    ? 'text-[#00f0ff] bg-[#00f0ff]/15'
                    : 'text-[#849495] hover:text-[#00f0ff] hover:bg-[#32353c]/50'
                }`}
              >
                {controlsMode === 'autohide' ? (
                  <PinOff className="w-3.5 h-3.5" />
                ) : (
                  <Pin className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onChangeControlsMode('hidden')}
                title="Hide controls sidebar"
                className="p-1 rounded-sm text-[#849495] hover:text-[#00f0ff] hover:bg-[#32353c]/50 transition-colors"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* SELECT ALGORITHM */}
          <div className="flex flex-col gap-2 border-b border-[#3b494b]/30 pb-4">
            <div className="flex items-center gap-1.5 text-[#b9cacb]">
              <GitFork className="w-4 h-4 text-[#00dbe9]" />
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#00dbe9]">
                Algorithm
              </h3>
            </div>

            <select
              value={selectedAlgorithm}
              onChange={(e) => setSelectedAlgorithm(e.target.value as AlgorithmType)}
              className="w-full bg-[#1d2026] border border-[#3b494b] rounded-sm font-mono text-xs py-1.5 px-3 text-white focus:border-[#00dbe9] focus:outline-none cursor-pointer"
            >
              <option value="astar">A* Search Optimizer</option>
              <option value="dijkstra">Dijkstra&apos;s Shortest Path</option>
              <option value="bfs">Breadth-First Explorer</option>
              <option value="dfs">Depth-First Pathfinder</option>
            </select>
            <p className="text-[10px] font-mono text-[#b9cacb]/70 leading-tight">
              {selectedAlgorithm === 'astar' && 'Heuristic search. Optimal when Weight W = 1.0.'}
              {selectedAlgorithm === 'dijkstra' && 'Cost-aware search. Detours around slow zones.'}
              {selectedAlgorithm === 'bfs' && 'Unweighted explorer. Ignores slow-zone costs.'}
              {selectedAlgorithm === 'dfs' && 'Deep-dive explorer. No shortest path guarantee.'}
            </p>
          </div>

          {/* PARAMETERS */}
          <div className="flex flex-col gap-3 border-b border-[#3b494b]/30 pb-4">
            <div className="flex items-center gap-1.5 text-[#b9cacb]">
              <Sliders className="w-4 h-4 text-[#00dbe9]" />
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#00dbe9]">
                Parameters
              </h3>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] text-[#b9cacb]">Allow Diagonals</span>
              <button
                type="button"
                aria-pressed={allowDiagonals}
                onClick={() => setAllowDiagonals(!allowDiagonals)}
                className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 outline-none ${
                  allowDiagonals ? 'bg-[#00f0ff]' : 'bg-[#32353c]'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
                    allowDiagonals ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span
                className="font-mono text-[11px] text-[#b9cacb]"
                title="Adds +0.5 cost per direction change in A* and Dijkstra"
              >
                Penalize Turns
              </span>
              <button
                type="button"
                aria-pressed={penalizeTurns}
                onClick={() => setPenalizeTurns(!penalizeTurns)}
                className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 outline-none ${
                  penalizeTurns ? 'bg-[#00f0ff]' : 'bg-[#32353c]'
                }`}
              >
                <div
                  className={`w-4 h-4 rounded-full bg-white transition-transform duration-200 ${
                    penalizeTurns ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span
                className="font-mono text-[11px] text-[#b9cacb]"
                title="Scales A* heuristic (1.0 = optimal)"
              >
                A* Weight (W):
              </span>
              <input
                type="number"
                min="1.0"
                max="10.0"
                step="0.5"
                value={weight}
                onChange={(e) => {
                  const parsed = parseFloat(e.target.value);
                  const clamped = Number.isNaN(parsed)
                    ? 1.0
                    : Math.min(10.0, Math.max(1.0, parsed));
                  setWeight(clamped);
                }}
                className="w-16 bg-[#1d2026] border border-[#3b494b] rounded-sm font-mono text-center text-white py-0.5 focus:border-[#00dbe9] focus:outline-none text-[11px]"
              />
            </div>
          </div>

          {/* DRAW MODE */}
          <div className="flex flex-col gap-3 border-b border-[#3b494b]/30 pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[#b9cacb]">
                <PenTool className="w-4 h-4 text-[#00dbe9]" />
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#00dbe9]">
                  Draw Mode
                </h3>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={onUndo}
                  disabled={!canUndo}
                  title="Undo (Ctrl+Z)"
                  className="p-1 rounded-sm border border-[#3b494b]/60 text-[#b9cacb] hover:text-[#00f0ff] hover:border-[#00dbe9] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onRedo}
                  disabled={!canRedo}
                  title="Redo (Ctrl+Y)"
                  className="p-1 rounded-sm border border-[#3b494b]/60 text-[#b9cacb] hover:text-[#00f0ff] hover:border-[#00dbe9] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setDrawMode('wall')}
                className={`flex flex-col items-center justify-center p-2 rounded-sm border transition-all ${
                  drawMode === 'wall'
                    ? 'border-[#00dbe9] bg-[#32353c]'
                    : 'border-[#3b494b]/60 bg-[#1d2026]/40 hover:bg-[#32353c]/50'
                }`}
              >
                <div className="w-3.5 h-3.5 bg-[#32353c] border border-[#849495] rounded-sm mb-1" />
                <span className="font-mono text-[9px] uppercase tracking-wider">Walls</span>
              </button>

              <button
                onClick={() => setDrawMode('weight')}
                title={`Weighted slow zone (cost ${TERRAIN_WEIGHT_COST}x)`}
                className={`flex flex-col items-center justify-center p-2 rounded-sm border transition-all ${
                  drawMode === 'weight'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-[#3b494b]/60 bg-[#1d2026]/40 hover:bg-[#32353c]/50'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 mb-1" />
                <span className="font-mono text-[9px] uppercase tracking-wider">
                  Slow ({TERRAIN_WEIGHT_COST}×)
                </span>
              </button>

              <button
                onClick={() => setDrawMode('erase')}
                className={`flex flex-col items-center justify-center p-2 rounded-sm border transition-all ${
                  drawMode === 'erase'
                    ? 'border-[#00dbe9] bg-[#32353c]'
                    : 'border-[#3b494b]/60 bg-[#1d2026]/40 hover:bg-[#32353c]/50'
                }`}
              >
                <Eraser className="w-4 h-4 text-[#b9cacb] mb-1" />
                <span className="font-mono text-[9px] uppercase tracking-wider">Erase</span>
              </button>

              <button
                onClick={handleClearBoard}
                className="flex flex-col items-center justify-center p-2 rounded-sm border border-[#3b494b]/60 bg-[#1d2026]/40 hover:bg-[#32353c]/50 hover:text-red-300 transition-all text-[#b9cacb]"
              >
                <Trash2 className="w-3.5 h-3.5 mb-1" />
                <span className="font-mono text-[9px] uppercase tracking-wider">Clear</span>
              </button>

              <button
                onClick={() => setDrawMode('start')}
                className={`flex flex-col items-center justify-center p-2 rounded-sm border transition-all ${
                  drawMode === 'start'
                    ? 'border-[#2ff801] bg-[#0f6d00]/30 text-[#bfb]'
                    : 'border-[#3b494b]/60 bg-[#1d2026]/40 hover:bg-[#32353c]/50'
                }`}
              >
                <div className="w-3.5 h-3.5 bg-[#2ae500] border border-[#2ff801] rounded-sm mb-1" />
                <span className="font-mono text-[9px] uppercase tracking-wider">Start</span>
              </button>

              <button
                onClick={() => setDrawMode('goal')}
                className={`flex flex-col items-center justify-center p-2 rounded-sm border transition-all ${
                  drawMode === 'goal'
                    ? 'border-[#ffb4ab] bg-[#93000a]/30 text-[#fbb]'
                    : 'border-[#3b494b]/60 bg-[#1d2026]/40 hover:bg-[#32353c]/50'
                }`}
              >
                <div className="w-3.5 h-3.5 bg-[#ffb4ab] border border-[#ffdad6] rounded-sm mb-1" />
                <span className="font-mono text-[9px] uppercase tracking-wider">Goal</span>
              </button>
            </div>
          </div>

          {/* MAZE GENERATORS */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-[#b9cacb]">
              <Shuffle className="w-4 h-4 text-[#00dbe9]" />
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#00dbe9]">
                Maze Generator
              </h3>
            </div>
            <div className="flex gap-2">
              <select
                value={selectedMaze}
                onChange={(e) => setSelectedMaze(e.target.value as MazeType)}
                className="flex-1 min-w-0 bg-[#1d2026] border border-[#3b494b] rounded-sm font-mono text-[11px] py-1.5 px-2 text-white focus:border-[#00dbe9] focus:outline-none cursor-pointer"
              >
                <option value="backtracker">Backtracker</option>
                <option value="division">Division Rooms</option>
                <option value="spiral">Spiral Corridor</option>
                <option value="random">Random Noise</option>
              </select>
              <button
                onClick={() => onGenerateMaze(selectedMaze)}
                className="px-3 py-1.5 rounded-sm bg-[#00dbe9]/15 border border-[#00dbe9]/60 text-[#00dbe9] font-mono text-[10px] font-bold uppercase hover:bg-[#00dbe9] hover:text-[#002022] transition-colors shrink-0"
              >
                Build
              </button>
            </div>
          </div>

          {/* SHORTCUT HINT */}
          <div className="hidden sm:block text-[9px] font-mono text-[#849495] leading-relaxed border-t border-[#3b494b]/20 pt-3">
            Keys: <kbd className="text-[#b9cacb]">Space</kbd> Play/Pause ·{' '}
            <kbd className="text-[#b9cacb]">S</kbd> Step ·{' '}
            <kbd className="text-[#b9cacb]">R</kbd> Clear ·{' '}
            <kbd className="text-[#b9cacb]">Ctrl+Z/Y</kbd> Undo/Redo
          </div>
        </div>
      </aside>

      {/* CENTRAL VIEWPORT */}
      <main className="flex-1 min-w-0 relative flex flex-col bg-[#10131a] scanline bg-grid-pattern min-h-[460px] xl:min-h-0">
        {/* Top Overlay Bar: Status Indicator & Sidebar Unhide Pills */}
        <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between gap-2 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            {controlsMode !== 'open' && (
              <button
                type="button"
                onClick={() => onChangeControlsMode('open')}
                onMouseEnter={controlsMode === 'autohide' ? enterControls : undefined}
                title={
                  controlsMode === 'autohide'
                    ? 'Click to pin Controls open'
                    : 'Show Controls sidebar'
                }
                className="bg-[#0b0e14]/90 backdrop-blur-md border border-[#3b494b]/60 hover:border-[#00dbe9] rounded-sm px-2.5 py-1 flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#b9cacb] hover:text-[#00f0ff] transition-colors"
              >
                <PanelLeftOpen className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Controls</span>
              </button>
            )}
            <div className="bg-[#0b0e14]/90 backdrop-blur-md border border-[#3b494b]/40 rounded-sm px-3 py-1 flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${ledColorClass}`} />
              <span className="font-mono text-xs text-[#b9cacb]">SYS_{telemetryStatus}</span>
            </div>
          </div>

          {telemetryMode !== 'open' && (
            <button
              type="button"
              onClick={() => onChangeTelemetryMode('open')}
              onMouseEnter={telemetryMode === 'autohide' ? enterTelemetry : undefined}
              title={
                telemetryMode === 'autohide'
                  ? 'Click to pin Telemetry open'
                  : 'Show Telemetry sidebar'
              }
              className="pointer-events-auto bg-[#0b0e14]/90 backdrop-blur-md border border-[#3b494b]/60 hover:border-[#00dbe9] rounded-sm px-2.5 py-1 flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#b9cacb] hover:text-[#00f0ff] transition-colors"
            >
              <span className="hidden sm:inline">Telemetry</span>
              <PanelRightOpen className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Grid Frame */}
        <div className="flex-1 overflow-auto no-scrollbar flex items-center justify-center p-4 pt-14 sm:p-6 sm:pt-14 pb-6 select-none">
          <div
            className="relative bg-[#1d2026]/90 border border-[#3b494b]/50 p-1 shadow-[0_0_40px_rgba(0,0,0,0.6)] shrink-0 touch-none"
            onPointerMove={handlePointerMoveOnGrid}
          >
            <div
              className="grid gap-[1px] bg-[#3b494b]/20"
              style={{
                gridTemplateColumns: `repeat(${numCols}, 18px)`,
                gridTemplateRows: `repeat(${numRows}, 18px)`,
              }}
            >
              {Array.from({ length: numRows }).map((_, r) =>
                Array.from({ length: numCols }).map((_, c) => {
                  const cellKey = `${r},${c}`;
                  let cellClass = 'bg-[#1d2026] hover:bg-[#00f0ff]/10';
                  const isWeighted = weightKeySet.has(cellKey);

                  if (r === start[0] && c === start[1]) {
                    cellClass = 'cell-start';
                  } else if (r === goal[0] && c === goal[1]) {
                    cellClass = 'cell-goal';
                  } else if (wallKeySet.has(cellKey)) {
                    cellClass = 'cell-wall';
                  } else if (pathKeySet.has(cellKey)) {
                    cellClass = isWeighted ? 'cell-path-weight' : 'cell-path';
                  } else if (visitedKeySet.has(cellKey)) {
                    cellClass = isWeighted ? 'cell-weight ring-1 ring-inset ring-[#00dbe9]/60' : 'cell-visited';
                  } else if (isWeighted) {
                    cellClass = 'cell-weight';
                  }

                  return (
                    <div
                      key={`${r}-${c}`}
                      data-row={r}
                      data-col={c}
                      className={`w-[18px] h-[18px] border border-[#3b494b]/20 transition-colors duration-75 ${cellClass}`}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        onCommitHistory();
                        isPointerDownRef.current = true;
                        lastPaintedCellRef.current = cellKey;
                        handleCellInteraction(r, c);
                      }}
                    />
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* BOTTOM PLAYBACK CONTROLLER */}
        <div className="min-h-16 py-2 bg-[#0b0e14]/90 backdrop-blur-md border-t border-[#3b494b]/30 w-full flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 shrink-0 z-20">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={handlePlayPauseToggle}
              title={isPlaying ? 'Pause (Space)' : canResume ? 'Resume (Space)' : 'Run simulation (Space)'}
              className="w-10 h-10 rounded-sm bg-[#00f0ff] text-[#00363a] flex items-center justify-center hover:bg-[#dbfcff] transition-all shadow-[0_0_15px_rgba(0,240,255,0.4)]"
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            <button
              onClick={handleStepForward}
              disabled={isPlaying || (visitedVisualList.length > 0 && animateIndex >= visitedVisualList.length)}
              className="w-8 h-8 rounded-sm border border-[#3b494b] text-[#b9cacb] flex items-center justify-center hover:bg-[#32353c] hover:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              title="Step forward 1 node (S)"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              onClick={resetAnimationStates}
              disabled={visitedVisualList.length === 0 && !showPath}
              className="w-8 h-8 rounded-sm border border-[#3b494b] text-[#b9cacb] flex items-center justify-center hover:bg-[#32353c] hover:text-white transition-all disabled:opacity-30 disabled:cursor-not-allowed"
              title="Clear path visualization (R)"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-3 flex-1 min-w-[140px] max-w-sm">
            <Gauge className="w-4 h-4 text-[#b9cacb] shrink-0" />
            <input
              type="range"
              min="1"
              max="100"
              value={speed}
              onChange={(e) => setSpeed(parseInt(e.target.value, 10))}
              className="w-full h-1 bg-[#32353c] rounded-full appearance-none cursor-pointer"
            />
            <span className="font-mono text-xs text-[#b9cacb] w-10 text-right">{speed}x</span>
          </div>

          <div className="flex items-center gap-2">
            <Grid className="w-4 h-4 text-[#b9cacb]" />
            <span className="font-mono text-xs text-[#b9cacb]">
              Grid: {numRows}x{numCols}
            </span>
          </div>
        </div>
      </main>

      {/* Desktop Auto-Hide Edge Zone: Right Telemetry */}
      {telemetryMode === 'autohide' && !telemetryHovered && (
        <div
          className="hidden xl:flex absolute right-0 top-0 bottom-0 w-3.5 z-30 items-center justify-end group cursor-pointer"
          onMouseEnter={enterTelemetry}
          title="Hover to reveal Telemetry & System Log"
        >
          <div className="w-1 h-16 rounded-l-full bg-[#00dbe9]/45 group-hover:bg-[#00f0ff] group-hover:w-1.5 transition-all shadow-[0_0_8px_rgba(0,219,233,0.4)]" />
        </div>
      )}

      {/* RIGHT SIDEBAR: Telemetry & logs */}
      <aside
        onMouseEnter={enterTelemetry}
        onMouseLeave={leaveTelemetry}
        className={`w-full xl:w-80 shrink-0 flex flex-col border-t xl:border-t-0 xl:border-l border-[#3b494b]/30 xl:h-full min-h-0 p-4 gap-4 xl:overflow-hidden transition-transform duration-200 ${
          telemetryMode === 'hidden'
            ? 'hidden'
            : telemetryMode === 'autohide'
              ? `xl:absolute xl:right-0 xl:top-0 xl:bottom-0 xl:z-30 bg-[#0b0e14]/95 backdrop-blur-2xl ${
                  telemetryHovered
                    ? 'xl:translate-x-0 xl:shadow-[-12px_0_40px_rgba(0,0,0,0.65)]'
                    : 'xl:translate-x-full hidden xl:flex'
                }`
              : 'bg-[#0b0e14]/50 z-20'
        }`}
      >
        <div className="flex items-center justify-between border-b border-[#3b494b]/30 pb-2 shrink-0 gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <TrendingUp className="w-4 h-4 shrink-0" style={{ color: unitColor }} />
            <h2
              className="font-mono text-xs font-bold uppercase tracking-wider truncate"
              style={{ color: unitColor }}
            >
              [{unitName}]
            </h2>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                onChangeTelemetryMode(telemetryMode === 'autohide' ? 'open' : 'autohide')
              }
              title={
                telemetryMode === 'autohide'
                  ? 'Pin telemetry open'
                  : 'Auto-hide telemetry (hover right edge to reveal)'
              }
              className={`hidden xl:inline-flex p-1 rounded-sm transition-colors ${
                telemetryMode === 'autohide'
                  ? 'text-[#00f0ff] bg-[#00f0ff]/15'
                  : 'text-[#849495] hover:text-[#00f0ff] hover:bg-[#32353c]/50'
              }`}
            >
              {telemetryMode === 'autohide' ? (
                <PinOff className="w-3.5 h-3.5" />
              ) : (
                <Pin className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onChangeTelemetryMode('hidden')}
              title="Hide telemetry sidebar"
              className="hidden xl:inline-flex p-1 rounded-sm text-[#849495] hover:text-[#00f0ff] hover:bg-[#32353c]/50 transition-colors"
            >
              <PanelRightClose className="w-3.5 h-3.5" />
            </button>
            <span
              className="w-2 h-2 rounded-full shrink-0 ml-0.5"
              style={{ backgroundColor: unitColor, boxShadow: `0 0 8px ${unitColor}` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 shrink-0">
          <div className="bg-[#1d2026]/50 border border-[#3b494b]/30 rounded-sm p-2.5 flex flex-col">
            <span className="font-mono text-[9px] text-[#b9cacb] uppercase mb-0.5">Status</span>
            <span className={`font-mono text-sm font-bold ${statusTextClass}`}>
              {telemetryStatus}
            </span>
          </div>
          <div className="bg-[#1d2026]/50 border border-[#3b494b]/30 rounded-sm p-2.5 flex flex-col">
            <span className="font-mono text-[9px] text-[#b9cacb] uppercase mb-0.5">Time</span>
            <span className="font-mono text-sm text-[#00dbe9] font-bold">
              {telemetryStatus === 'FINISHED' || telemetryStatus === 'NO_PATH'
                ? `${simTimeMs} ms`
                : '0.00 ms'}
            </span>
          </div>
          <div className="bg-[#1d2026]/50 border border-[#3b494b]/30 rounded-sm p-2.5 flex flex-col">
            <span className="font-mono text-[9px] text-[#b9cacb] uppercase mb-0.5">Path / Cost</span>
            <span className="font-mono text-sm text-white font-bold">
              {showPath && pathFound ? `${solvedPath.length + 1} / ${pathCost}` : '0'}
            </span>
          </div>
          <div className="bg-[#1d2026]/50 border border-[#3b494b]/30 rounded-sm p-2.5 flex flex-col">
            <span className="font-mono text-[9px] text-[#b9cacb] uppercase mb-0.5">Nodes / Turns</span>
            <span className="font-mono text-sm text-white font-bold">
              {showPath
                ? `${visitedVisualList.length} / ${pathTurns}`
                : isPlaying || isPaused
                  ? `${animateIndex} / 0`
                  : '0 / 0'}
            </span>
          </div>
        </div>

        <div className="flex flex-col flex-1 min-h-[200px] max-h-64 xl:max-h-none border border-[#3b494b]/30 rounded-sm bg-[#0b0e14] overflow-hidden">
          <div className="bg-[#32353c]/20 px-3 py-1.5 border-b border-[#3b494b]/30 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-[#b9cacb]" />
              <span className="font-mono text-[10px] text-[#b9cacb] uppercase">System Log</span>
            </div>
            <button
              onClick={onClearLogs}
              className="text-[9px] font-mono text-[#b9cacb]/50 hover:text-white uppercase transition-colors"
            >
              Clear
            </button>
          </div>

          <div className="p-3 font-mono text-[10px] space-y-2 overflow-y-auto flex-1 min-h-0 font-medium select-text">
            {logs.map((log) => {
              let colorClass = 'text-white';
              if (log.type === 'success') colorClass = 'text-[#2ae500]';
              else if (log.type === 'error') colorClass = 'text-[#ffb4ab]';
              else if (log.type === 'warning') colorClass = 'text-[#ffcec8]';
              else if (log.type === 'info') colorClass = 'text-[#00dbe9]';

              return (
                <div key={log.id} className="leading-normal">
                  <span className="text-[#849495] mr-1">[{log.timestamp}]</span>
                  <span className={colorClass}>&gt; {log.text}</span>
                </div>
              );
            })}
          </div>
        </div>
      </aside>
    </div>
  );
}
