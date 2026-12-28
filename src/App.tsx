import { useState, useCallback } from 'react';
import { ActiveTab, AlgorithmType, LogEntry, SpeedMode } from './types';
import { BASE_GRID_DENSITY, DEFAULT_PRESETS, scaleTopologyToDensity } from './utils/presets';
import SideNavBar from './components/SideNavBar';
import TopAppBar from './components/TopAppBar';
import SimulatorTab from './components/SimulatorTab';
import SettingsTab from './components/SettingsTab';
import ComparisonTab from './components/ComparisonTab';
import GuidesTab from './components/GuidesTab';

const getInitialLogs = (): LogEntry[] => {
  const timeStr = new Date().toTimeString().split(' ')[0];
  return [
    {
      id: 'log_init',
      text: 'Initiating NaviX platform orchestration unit v2.4.0... OK',
      type: 'info',
      timestamp: timeStr,
    },
    {
      id: 'log_preset',
      text: 'Loading default warehouse preset aisles topology...',
      type: 'info',
      timestamp: timeStr,
    },
    {
      id: 'log_start',
      text: 'Set start telemetry coordinate node to [5, 5]',
      type: 'success',
      timestamp: timeStr,
    },
    {
      id: 'log_goal',
      text: 'Set goal telemetry coordinate node to [25, 25]',
      type: 'success',
      timestamp: timeStr,
    },
    {
      id: 'log_wait',
      text: 'Awaiting pathfinding solver initialization...',
      type: 'info',
      timestamp: timeStr,
    },
  ];
};

const defaultWarehouse = DEFAULT_PRESETS[0];

const speedModeToValue = (mode: SpeedMode): number =>
  mode === 'fast' ? 90 : mode === 'med' ? 50 : 20;

const speedValueToMode = (value: number): SpeedMode =>
  value >= 75 ? 'fast' : value >= 35 ? 'med' : 'slow';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Shared application state
  const [gridDensity, setGridDensity] = useState<number>(BASE_GRID_DENSITY);
  const [allowDiagonals, setAllowDiagonals] = useState<boolean>(true);
  const [weight, setWeight] = useState<number>(1.0); // A* heuristic weight (1.0 = optimal)
  const [speed, setSpeed] = useState<number>(50); // Playback speed (1..100)
  const [selectedAlgorithm, setSelectedAlgorithm] = useState<AlgorithmType>('astar');
  const [activePreset, setActivePreset] = useState<string>('warehouse');

  // Grid topology
  const [start, setStart] = useState<[number, number]>(defaultWarehouse.start);
  const [goal, setGoal] = useState<[number, number]>(defaultWarehouse.goal);
  const [walls, setWalls] = useState<[number, number][]>(defaultWarehouse.walls);

  const [logs, setLogs] = useState<LogEntry[]>(getInitialLogs);

  const handleAddLog = useCallback((text: string, type: LogEntry['type'] = 'info') => {
    const timeStr = new Date().toTimeString().split(' ')[0];
    const newLog: LogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      text,
      type,
      timestamp: timeStr,
    };
    setLogs((prev) => [newLog, ...prev].slice(0, 150));
  }, []);

  const handleClearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  const handleChangeGridDensity = (nextDensity: number) => {
    if (nextDensity === gridDensity) return;
    const scaled = scaleTopologyToDensity(walls, start, goal, gridDensity, nextDensity);
    setGridDensity(nextDensity);
    setWalls(scaled.walls);
    setStart(scaled.start);
    setGoal(scaled.goal);
    handleAddLog(
      `Grid density resized to ${nextDensity}x${nextDensity}. Coordinates scaled proportionally.`,
      'warning'
    );
  };

  const handleWallsChange = (nextWalls: [number, number][]) => {
    setWalls(nextWalls);
    setActivePreset('');
  };

  const handleStartChange = (nextStart: [number, number]) => {
    setStart(nextStart);
    setWalls((prev) => prev.filter(([r, c]) => !(r === nextStart[0] && c === nextStart[1])));
    setActivePreset('');
  };

  const handleGoalChange = (nextGoal: [number, number]) => {
    setGoal(nextGoal);
    setWalls((prev) => prev.filter(([r, c]) => !(r === nextGoal[0] && c === nextGoal[1])));
    setActivePreset('');
  };

  const handleResetBoard = () => {
    const safeStart: [number, number] = [Math.min(5, gridDensity - 2), Math.min(5, gridDensity - 2)];
    const safeGoal: [number, number] = [
      Math.max(safeStart[0] + 1, gridDensity - 5),
      Math.max(safeStart[1] + 1, gridDensity - 5),
    ];
    setWalls([]);
    setStart([Math.min(safeStart[0], gridDensity - 1), Math.min(safeStart[1], gridDensity - 1)]);
    setGoal([Math.min(safeGoal[0], gridDensity - 1), Math.min(safeGoal[1], gridDensity - 1)]);
    setActivePreset('open_field');
    handleAddLog('Active session reset. Walls cleared and positions set to safe defaults.', 'warning');
  };

  const handleRandomMaze = () => {
    const randomizedWalls: [number, number][] = [];
    for (let r = 0; r < gridDensity; r++) {
      for (let c = 0; c < gridDensity; c++) {
        if ((r === start[0] && c === start[1]) || (r === goal[0] && c === goal[1])) continue;
        if (Math.random() < 0.28) {
          randomizedWalls.push([r, c]);
        }
      }
    }
    setWalls(randomizedWalls);
    setActivePreset('');
    handleAddLog(
      `Randomized grid generated with ${randomizedWalls.length} obstacle cells.`,
      'success'
    );
  };

  const handleDeepNewSimulation = () => {
    setGridDensity(BASE_GRID_DENSITY);
    setAllowDiagonals(true);
    setWeight(1.0);
    setSpeed(50);
    setSelectedAlgorithm('astar');
    setStart(defaultWarehouse.start);
    setGoal(defaultWarehouse.goal);
    setWalls(defaultWarehouse.walls);
    setActivePreset(defaultWarehouse.id);
    setActiveTab('simulator');
    setMobileMenuOpen(false);
    handleAddLog('New precision simulation initialized with default warehouse preset.', 'success');
  };

  return (
    <div className="bg-[#10131a] text-white min-h-screen flex flex-col font-sans antialiased selection:bg-[#00f0ff] selection:text-[#002022]">
      <TopAppBar
        onReset={handleResetBoard}
        onRandomMaze={handleRandomMaze}
        onToggleMenu={() => setMobileMenuOpen((prev) => !prev)}
      />

      <div className="flex flex-1 min-h-0">
        <SideNavBar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onNewSimulation={handleDeepNewSimulation}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex-1 lg:ml-64 min-w-0 pt-16 min-h-screen flex flex-col">
          {activeTab === 'simulator' && (
            <SimulatorTab
              gridDensity={gridDensity}
              allowDiagonals={allowDiagonals}
              setAllowDiagonals={setAllowDiagonals}
              weight={weight}
              setWeight={setWeight}
              speed={speed}
              setSpeed={setSpeed}
              selectedAlgorithm={selectedAlgorithm}
              setSelectedAlgorithm={setSelectedAlgorithm}
              walls={walls}
              setWalls={handleWallsChange}
              start={start}
              setStart={handleStartChange}
              goal={goal}
              setGoal={handleGoalChange}
              onAddLog={handleAddLog}
              logs={logs}
              onClearLogs={handleClearLogs}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              gridDensity={gridDensity}
              onChangeGridDensity={handleChangeGridDensity}
              speed={speedValueToMode(speed)}
              setSpeed={(mode) => setSpeed(speedModeToValue(mode))}
              walls={walls}
              setWalls={setWalls}
              start={start}
              setStart={setStart}
              goal={goal}
              setGoal={setGoal}
              activePreset={activePreset}
              setActivePreset={setActivePreset}
              onApplyDensityDirect={setGridDensity}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'comparison' && (
            <ComparisonTab
              gridDensity={gridDensity}
              allowDiagonals={allowDiagonals}
              weight={weight}
              walls={walls}
              start={start}
              goal={goal}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'guides' && <GuidesTab />}
        </div>
      </div>
    </div>
  );
}
