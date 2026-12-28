import { useState, useCallback, useEffect } from 'react';
import { ActiveTab, AlgorithmType, LogEntry, MazeType, SidebarMode, SpeedMode, UnitWorkspace } from './types';
import { BASE_GRID_DENSITY, DEFAULT_PRESETS, scaleTopologyToDensity } from './utils/presets';
import { generateMaze } from './utils/mazes';
import {
  UNIT_ACCENT_COLORS,
  createInitialUnitLogs,
  createUnitWorkspace,
  loadLayoutPrefs,
  loadUnitsFromStorage,
  persistLayoutPrefs,
  persistUnitsToStorage,
} from './utils/storage';
import SideNavBar from './components/SideNavBar';
import TopAppBar from './components/TopAppBar';
import SimulatorTab from './components/SimulatorTab';
import FleetTab from './components/FleetTab';
import UnitsTab from './components/UnitsTab';
import SettingsTab from './components/SettingsTab';
import ComparisonTab from './components/ComparisonTab';
import GuidesTab from './components/GuidesTab';

interface GridSnapshot {
  walls: [number, number][];
  weights: [number, number][];
  start: [number, number];
  goal: [number, number];
  activePreset: string;
}

interface UnitHistory {
  past: GridSnapshot[];
  future: GridSnapshot[];
}

const MAX_HISTORY = 40;
const defaultWarehouse = DEFAULT_PRESETS[0];

const speedModeToValue = (mode: SpeedMode): number =>
  mode === 'fast' ? 90 : mode === 'med' ? 50 : 20;

const speedValueToMode = (value: number): SpeedMode =>
  value >= 75 ? 'fast' : value >= 35 ? 'med' : 'slow';

const cloneSnapshot = (unit: UnitWorkspace): GridSnapshot => ({
  walls: unit.walls.map(([r, c]) => [r, c] as [number, number]),
  weights: unit.weights.map(([r, c]) => [r, c] as [number, number]),
  start: [unit.start[0], unit.start[1]],
  goal: [unit.goal[0], unit.goal[1]],
  activePreset: unit.activePreset,
});

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const [initialFleet] = useState(() => loadUnitsFromStorage());
  const [units, setUnits] = useState<UnitWorkspace[]>(initialFleet.units);
  const [activeUnitId, setActiveUnitId] = useState<string>(initialFleet.activeUnitId);
  const [historyByUnit, setHistoryByUnit] = useState<Record<string, UnitHistory>>({});
  const [layoutPrefs, setLayoutPrefs] = useState(() => loadLayoutPrefs());

  const activeUnit = units.find((u) => u.id === activeUnitId) ?? units[0];
  const activeHistory = historyByUnit[activeUnit.id] ?? { past: [], future: [] };

  useEffect(() => {
    persistUnitsToStorage(units, activeUnit.id);
  }, [units, activeUnit.id]);

  useEffect(() => {
    persistLayoutPrefs(layoutPrefs);
  }, [layoutPrefs]);

  const setSidebarMode = (
    key: 'navSidebar' | 'controlsSidebar' | 'telemetrySidebar',
    mode: SidebarMode
  ) => {
    setLayoutPrefs((prev) => ({ ...prev, [key]: mode }));
  };

  const updateActiveUnit = useCallback(
    (updater: (unit: UnitWorkspace) => UnitWorkspace) => {
      setUnits((prev) => prev.map((u) => (u.id === activeUnit.id ? updater(u) : u)));
    },
    [activeUnit.id]
  );

  const handleAddLog = useCallback(
    (text: string, type: LogEntry['type'] = 'info') => {
      const timeStr = new Date().toTimeString().split(' ')[0];
      const newLog: LogEntry = {
        id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        text,
        type,
        timestamp: timeStr,
      };
      setUnits((prev) =>
        prev.map((u) =>
          u.id === activeUnit.id ? { ...u, logs: [newLog, ...u.logs].slice(0, 150) } : u
        )
      );
    },
    [activeUnit.id]
  );

  const handleClearLogs = useCallback(() => {
    updateActiveUnit((u) => ({ ...u, logs: [] }));
  }, [updateActiveUnit]);

  // Undo / Redo helpers
  const commitHistorySnapshot = useCallback(() => {
    const snap = cloneSnapshot(activeUnit);
    setHistoryByUnit((prev) => {
      const existing = prev[activeUnit.id] ?? { past: [], future: [] };
      return {
        ...prev,
        [activeUnit.id]: {
          past: [...existing.past, snap].slice(-MAX_HISTORY),
          future: [],
        },
      };
    });
  }, [activeUnit]);

  const handleUndo = useCallback(() => {
    const existing = historyByUnit[activeUnit.id];
    if (!existing || existing.past.length === 0) return;
    const previous = existing.past[existing.past.length - 1];
    const currentSnap = cloneSnapshot(activeUnit);

    setHistoryByUnit((prev) => ({
      ...prev,
      [activeUnit.id]: {
        past: existing.past.slice(0, -1),
        future: [currentSnap, ...existing.future].slice(0, MAX_HISTORY),
      },
    }));

    updateActiveUnit((u) => ({
      ...u,
      walls: previous.walls,
      weights: previous.weights,
      start: previous.start,
      goal: previous.goal,
      activePreset: previous.activePreset,
    }));
  }, [activeUnit, historyByUnit, updateActiveUnit]);

  const handleRedo = useCallback(() => {
    const existing = historyByUnit[activeUnit.id];
    if (!existing || existing.future.length === 0) return;
    const next = existing.future[0];
    const currentSnap = cloneSnapshot(activeUnit);

    setHistoryByUnit((prev) => ({
      ...prev,
      [activeUnit.id]: {
        past: [...existing.past, currentSnap].slice(-MAX_HISTORY),
        future: existing.future.slice(1),
      },
    }));

    updateActiveUnit((u) => ({
      ...u,
      walls: next.walls,
      weights: next.weights,
      start: next.start,
      goal: next.goal,
      activePreset: next.activePreset,
    }));
  }, [activeUnit, historyByUnit, updateActiveUnit]);

  // Unit management actions
  const handleSelectUnit = (unitId: string, openSimulator = false) => {
    setActiveUnitId(unitId);
    if (openSimulator) setActiveTab('simulator');
  };

  const handleAddUnit = (options?: {
    name?: string;
    role?: string;
    accentColor?: string;
    presetId?: string;
  }) => {
    const preset =
      DEFAULT_PRESETS.find((p) => p.id === options?.presetId) ?? DEFAULT_PRESETS[0];
    const newUnit = createUnitWorkspace({
      name: options?.name,
      role: options?.role,
      accentColor: options?.accentColor,
      preset,
      existingCount: units.length,
    });
    setUnits((prev) => [...prev, newUnit]);
    setActiveUnitId(newUnit.id);
    if (options) {
      setActiveTab('simulator');
    }
  };

  const handleImportUnit = (unit: UnitWorkspace) => {
    setUnits((prev) => [...prev, unit]);
    setActiveUnitId(unit.id);
    setActiveTab('simulator');
  };

  const handleUpdateUnitMeta = (
    unitId: string,
    patch: { name: string; role: string; accentColor: string }
  ) => {
    const nextName = patch.name.trim().toUpperCase();
    if (!nextName) return;
    const timeStr = new Date().toTimeString().split(' ')[0];
    setUnits((prev) =>
      prev.map((u) => {
        if (u.id !== unitId) return u;
        const renamed = u.name !== nextName;
        const nextLogs = renamed
          ? [
              {
                id: `log_rename_${Date.now()}`,
                text: `Unit renamed from [${u.name}] to [${nextName}].`,
                type: 'info' as const,
                timestamp: timeStr,
              },
              ...u.logs,
            ].slice(0, 150)
          : u.logs;
        return {
          ...u,
          name: nextName,
          role: patch.role.trim() || 'Precision Planning',
          accentColor: patch.accentColor,
          logs: nextLogs,
        };
      })
    );
  };

  const handleDuplicateUnit = (unitId: string) => {
    const source = units.find((u) => u.id === unitId);
    if (!source) return;
    const timeStr = new Date().toTimeString().split(' ')[0];
    const clone: UnitWorkspace = {
      ...source,
      id: `unit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `${source.name}_COPY`.slice(0, 24),
      accentColor: UNIT_ACCENT_COLORS[units.length % UNIT_ACCENT_COLORS.length],
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
      start: [source.start[0], source.start[1]],
      goal: [source.goal[0], source.goal[1]],
      walls: source.walls.map(([r, c]) => [r, c] as [number, number]),
      weights: source.weights.map(([r, c]) => [r, c] as [number, number]),
      logs: [
        {
          id: `log_clone_${Date.now()}`,
          text: `Cloned topology and settings from [${source.name}].`,
          type: 'success',
          timestamp: timeStr,
        },
      ],
    };
    setUnits((prev) => [...prev, clone]);
    setActiveUnitId(clone.id);
  };

  const handleResetUnitById = (unitId: string) => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.id !== unitId) return u;
        return {
          ...u,
          gridDensity: BASE_GRID_DENSITY,
          allowDiagonals: true,
          penalizeTurns: false,
          weight: 1.0,
          speed: 50,
          selectedAlgorithm: 'astar',
          activePreset: defaultWarehouse.id,
          start: [defaultWarehouse.start[0], defaultWarehouse.start[1]],
          goal: [defaultWarehouse.goal[0], defaultWarehouse.goal[1]],
          walls: defaultWarehouse.walls.map(([r, c]) => [r, c] as [number, number]),
          weights: [],
          logs: createInitialUnitLogs(u.name, defaultWarehouse.name),
        };
      })
    );
    setHistoryByUnit((prev) => {
      const next = { ...prev };
      delete next[unitId];
      return next;
    });
  };

  const handleDeleteUnit = (unitId: string) => {
    if (units.length <= 1) return;
    const remaining = units.filter((u) => u.id !== unitId);
    setUnits(remaining);
    if (activeUnitId === unitId) {
      setActiveUnitId(remaining[0].id);
    }
    setHistoryByUnit((prev) => {
      const next = { ...prev };
      delete next[unitId];
      return next;
    });
  };

  // Active unit setters
  const handleSetAllowDiagonals = (allowDiagonals: boolean) =>
    updateActiveUnit((u) => ({ ...u, allowDiagonals }));

  const handleSetPenalizeTurns = (penalizeTurns: boolean) =>
    updateActiveUnit((u) => ({ ...u, penalizeTurns }));

  const handleSetWeight = (weight: number) => updateActiveUnit((u) => ({ ...u, weight }));

  const handleSetSpeed = (speed: number) => updateActiveUnit((u) => ({ ...u, speed }));

  const handleSetAlgorithm = (selectedAlgorithm: AlgorithmType) =>
    updateActiveUnit((u) => ({ ...u, selectedAlgorithm }));

  const handleSetActivePreset = (activePreset: string) =>
    updateActiveUnit((u) => ({ ...u, activePreset }));

  const handleApplyDensityDirect = (gridDensity: number) =>
    updateActiveUnit((u) => ({ ...u, gridDensity }));

  const handleChangeGridDensity = (nextDensity: number) => {
    if (nextDensity === activeUnit.gridDensity) return;
    updateActiveUnit((u) => {
      const scaled = scaleTopologyToDensity(
        u.walls,
        u.start,
        u.goal,
        u.gridDensity,
        nextDensity,
        u.weights
      );
      const timeStr = new Date().toTimeString().split(' ')[0];
      return {
        ...u,
        gridDensity: nextDensity,
        walls: scaled.walls,
        weights: scaled.weights,
        start: scaled.start,
        goal: scaled.goal,
        logs: [
          {
            id: `log_density_${Date.now()}`,
            text: `Grid density resized to ${nextDensity}x${nextDensity}. Coordinates scaled proportionally.`,
            type: 'warning' as const,
            timestamp: timeStr,
          },
          ...u.logs,
        ].slice(0, 150),
      };
    });
  };

  const handleWallsChange = (nextWalls: [number, number][]) =>
    updateActiveUnit((u) => ({ ...u, walls: nextWalls, activePreset: '' }));

  const handleWallsDirect = (nextWalls: [number, number][]) =>
    updateActiveUnit((u) => ({ ...u, walls: nextWalls }));

  const handleWeightsChange = (nextWeights: [number, number][]) =>
    updateActiveUnit((u) => ({ ...u, weights: nextWeights, activePreset: '' }));

  const handleWeightsDirect = (nextWeights: [number, number][]) =>
    updateActiveUnit((u) => ({ ...u, weights: nextWeights }));

  const handleStartChange = (nextStart: [number, number]) =>
    updateActiveUnit((u) => ({
      ...u,
      start: nextStart,
      walls: u.walls.filter(([r, c]) => !(r === nextStart[0] && c === nextStart[1])),
      weights: u.weights.filter(([r, c]) => !(r === nextStart[0] && c === nextStart[1])),
      activePreset: '',
    }));

  const handleStartDirect = (nextStart: [number, number]) =>
    updateActiveUnit((u) => ({ ...u, start: nextStart }));

  const handleGoalChange = (nextGoal: [number, number]) =>
    updateActiveUnit((u) => ({
      ...u,
      goal: nextGoal,
      walls: u.walls.filter(([r, c]) => !(r === nextGoal[0] && c === nextGoal[1])),
      weights: u.weights.filter(([r, c]) => !(r === nextGoal[0] && c === nextGoal[1])),
      activePreset: '',
    }));

  const handleGoalDirect = (nextGoal: [number, number]) =>
    updateActiveUnit((u) => ({ ...u, goal: nextGoal }));

  const handleGenerateMaze = (type: MazeType) => {
    commitHistorySnapshot();
    const generated = generateMaze(type, activeUnit.gridDensity, activeUnit.start, activeUnit.goal);
    updateActiveUnit((u) => ({ ...u, walls: generated, weights: [], activePreset: '' }));
    const labels: Record<MazeType, string> = {
      random: 'Random Scatter',
      backtracker: 'Recursive Backtracker',
      division: 'Recursive Division',
      spiral: 'Spiral Corridor',
    };
    handleAddLog(
      `Generated ${labels[type]} maze for [${activeUnit.name}] (${generated.length} walls).`,
      'success'
    );
  };

  const handleResetBoard = () => {
    commitHistorySnapshot();
    const density = activeUnit.gridDensity;
    const safeStart: [number, number] = [Math.min(5, density - 2), Math.min(5, density - 2)];
    const safeGoal: [number, number] = [
      Math.max(safeStart[0] + 1, density - 5),
      Math.max(safeStart[1] + 1, density - 5),
    ];
    updateActiveUnit((u) => ({
      ...u,
      walls: [],
      weights: [],
      start: [Math.min(safeStart[0], density - 1), Math.min(safeStart[1], density - 1)],
      goal: [Math.min(safeGoal[0], density - 1), Math.min(safeGoal[1], density - 1)],
      activePreset: 'open_field',
    }));
    handleAddLog(
      `[${activeUnit.name}] board cleared. Walls and slow zones removed.`,
      'warning'
    );
  };

  return (
    <div className="bg-[#10131a] text-white min-h-screen flex flex-col font-sans antialiased selection:bg-[#00f0ff] selection:text-[#002022]">
      <TopAppBar
        onReset={handleResetBoard}
        onRandomMaze={() => handleGenerateMaze('random')}
        onToggleMenu={() => setMobileMenuOpen((prev) => !prev)}
        navSidebarMode={layoutPrefs.navSidebar}
        onToggleNavDesktop={() =>
          setSidebarMode('navSidebar', layoutPrefs.navSidebar === 'open' ? 'hidden' : 'open')
        }
      />

      <div className="flex flex-1 min-h-0">
        <SideNavBar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          units={units}
          activeUnit={activeUnit}
          onSelectUnit={(id) => handleSelectUnit(id, false)}
          onQuickAddUnit={() => {
            handleAddUnit();
            setActiveTab('simulator');
          }}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          sidebarMode={layoutPrefs.navSidebar}
          onChangeMode={(mode) => setSidebarMode('navSidebar', mode)}
        />

        <div
          className={`flex-1 min-w-0 pt-16 min-h-screen flex flex-col transition-[margin] duration-200 ${
            layoutPrefs.navSidebar === 'open' ? 'lg:ml-64' : 'lg:ml-0'
          }`}
        >
          {activeTab === 'simulator' && (
            <SimulatorTab
              unitId={activeUnit.id}
              unitName={activeUnit.name}
              unitColor={activeUnit.accentColor}
              gridDensity={activeUnit.gridDensity}
              allowDiagonals={activeUnit.allowDiagonals}
              setAllowDiagonals={handleSetAllowDiagonals}
              penalizeTurns={activeUnit.penalizeTurns}
              setPenalizeTurns={handleSetPenalizeTurns}
              weight={activeUnit.weight}
              setWeight={handleSetWeight}
              speed={activeUnit.speed}
              setSpeed={handleSetSpeed}
              selectedAlgorithm={activeUnit.selectedAlgorithm}
              setSelectedAlgorithm={handleSetAlgorithm}
              walls={activeUnit.walls}
              setWalls={handleWallsChange}
              weights={activeUnit.weights}
              setWeights={handleWeightsChange}
              start={activeUnit.start}
              setStart={handleStartChange}
              goal={activeUnit.goal}
              setGoal={handleGoalChange}
              onGenerateMaze={handleGenerateMaze}
              onCommitHistory={commitHistorySnapshot}
              onUndo={handleUndo}
              onRedo={handleRedo}
              canUndo={activeHistory.past.length > 0}
              canRedo={activeHistory.future.length > 0}
              onAddLog={handleAddLog}
              logs={activeUnit.logs}
              onClearLogs={handleClearLogs}
              controlsMode={layoutPrefs.controlsSidebar}
              onChangeControlsMode={(mode) => setSidebarMode('controlsSidebar', mode)}
              telemetryMode={layoutPrefs.telemetrySidebar}
              onChangeTelemetryMode={(mode) => setSidebarMode('telemetrySidebar', mode)}
            />
          )}

          {activeTab === 'fleet' && (
            <FleetTab
              units={units}
              activeUnit={activeUnit}
              onQuickAddUnit={() => handleAddUnit()}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'units' && (
            <UnitsTab
              units={units}
              activeUnitId={activeUnit.id}
              onSelectUnit={handleSelectUnit}
              onAddUnit={handleAddUnit}
              onImportUnit={handleImportUnit}
              onUpdateUnitMeta={handleUpdateUnitMeta}
              onDuplicateUnit={handleDuplicateUnit}
              onResetUnit={handleResetUnitById}
              onDeleteUnit={handleDeleteUnit}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsTab
              gridDensity={activeUnit.gridDensity}
              onChangeGridDensity={handleChangeGridDensity}
              speed={speedValueToMode(activeUnit.speed)}
              setSpeed={(mode) => handleSetSpeed(speedModeToValue(mode))}
              walls={activeUnit.walls}
              setWalls={handleWallsDirect}
              weights={activeUnit.weights}
              setWeights={handleWeightsDirect}
              start={activeUnit.start}
              setStart={handleStartDirect}
              goal={activeUnit.goal}
              setGoal={handleGoalDirect}
              activePreset={activeUnit.activePreset}
              setActivePreset={handleSetActivePreset}
              onApplyDensityDirect={handleApplyDensityDirect}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'comparison' && (
            <ComparisonTab
              gridDensity={activeUnit.gridDensity}
              allowDiagonals={activeUnit.allowDiagonals}
              penalizeTurns={activeUnit.penalizeTurns}
              weight={activeUnit.weight}
              walls={activeUnit.walls}
              weights={activeUnit.weights}
              start={activeUnit.start}
              goal={activeUnit.goal}
              onAddLog={handleAddLog}
            />
          )}

          {activeTab === 'guides' && <GuidesTab />}
        </div>
      </div>
    </div>
  );
}
