import { useState, useCallback, useEffect } from 'react';
import { ActiveTab, AlgorithmType, LogEntry, SpeedMode, UnitWorkspace } from './types';
import { BASE_GRID_DENSITY, DEFAULT_PRESETS, scaleTopologyToDensity } from './utils/presets';
import {
  UNIT_ACCENT_COLORS,
  createInitialUnitLogs,
  createUnitWorkspace,
  loadUnitsFromStorage,
  persistUnitsToStorage,
} from './utils/storage';
import SideNavBar from './components/SideNavBar';
import TopAppBar from './components/TopAppBar';
import SimulatorTab from './components/SimulatorTab';
import UnitsTab from './components/UnitsTab';
import SettingsTab from './components/SettingsTab';
import ComparisonTab from './components/ComparisonTab';
import GuidesTab from './components/GuidesTab';

const defaultWarehouse = DEFAULT_PRESETS[0];

const speedModeToValue = (mode: SpeedMode): number =>
  mode === 'fast' ? 90 : mode === 'med' ? 50 : 20;

const speedValueToMode = (value: number): SpeedMode =>
  value >= 75 ? 'fast' : value >= 35 ? 'med' : 'slow';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  const [initialFleet] = useState(() => loadUnitsFromStorage());
  const [units, setUnits] = useState<UnitWorkspace[]>(initialFleet.units);
  const [activeUnitId, setActiveUnitId] = useState<string>(initialFleet.activeUnitId);

  const activeUnit = units.find((u) => u.id === activeUnitId) ?? units[0];

  // Auto-persist fleet state
  useEffect(() => {
    persistUnitsToStorage(units, activeUnit.id);
  }, [units, activeUnit.id]);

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
          weight: 1.0,
          speed: 50,
          selectedAlgorithm: 'astar',
          activePreset: defaultWarehouse.id,
          start: [defaultWarehouse.start[0], defaultWarehouse.start[1]],
          goal: [defaultWarehouse.goal[0], defaultWarehouse.goal[1]],
          walls: defaultWarehouse.walls.map(([r, c]) => [r, c] as [number, number]),
          logs: createInitialUnitLogs(u.name, defaultWarehouse.name),
        };
      })
    );
  };

  const handleDeleteUnit = (unitId: string) => {
    if (units.length <= 1) return;
    const remaining = units.filter((u) => u.id !== unitId);
    setUnits(remaining);
    if (activeUnitId === unitId) {
      setActiveUnitId(remaining[0].id);
    }
  };

  // Active unit setters
  const handleSetAllowDiagonals = (allowDiagonals: boolean) =>
    updateActiveUnit((u) => ({ ...u, allowDiagonals }));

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
      const scaled = scaleTopologyToDensity(u.walls, u.start, u.goal, u.gridDensity, nextDensity);
      const timeStr = new Date().toTimeString().split(' ')[0];
      return {
        ...u,
        gridDensity: nextDensity,
        walls: scaled.walls,
        start: scaled.start,
        goal: scaled.goal,
        logs: [
          {
            id: `log_density_${Date.now()}`,
            text: `Grid density resized to ${nextDensity}x${nextDensity}. Coordinates scaled proportionally.`,
            type: 'warning',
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

  const handleStartChange = (nextStart: [number, number]) =>
    updateActiveUnit((u) => ({
      ...u,
      start: nextStart,
      walls: u.walls.filter(([r, c]) => !(r === nextStart[0] && c === nextStart[1])),
      activePreset: '',
    }));

  const handleStartDirect = (nextStart: [number, number]) =>
    updateActiveUnit((u) => ({ ...u, start: nextStart }));

  const handleGoalChange = (nextGoal: [number, number]) =>
    updateActiveUnit((u) => ({
      ...u,
      goal: nextGoal,
      walls: u.walls.filter(([r, c]) => !(r === nextGoal[0] && c === nextGoal[1])),
      activePreset: '',
    }));

  const handleGoalDirect = (nextGoal: [number, number]) =>
    updateActiveUnit((u) => ({ ...u, goal: nextGoal }));

  const handleResetBoard = () => {
    const density = activeUnit.gridDensity;
    const safeStart: [number, number] = [Math.min(5, density - 2), Math.min(5, density - 2)];
    const safeGoal: [number, number] = [
      Math.max(safeStart[0] + 1, density - 5),
      Math.max(safeStart[1] + 1, density - 5),
    ];
    updateActiveUnit((u) => ({
      ...u,
      walls: [],
      start: [Math.min(safeStart[0], density - 1), Math.min(safeStart[1], density - 1)],
      goal: [Math.min(safeGoal[0], density - 1), Math.min(safeGoal[1], density - 1)],
      activePreset: 'open_field',
    }));
    handleAddLog(
      `[${activeUnit.name}] board cleared. Walls removed and positions reset.`,
      'warning'
    );
  };

  const handleRandomMaze = () => {
    const density = activeUnit.gridDensity;
    const randomizedWalls: [number, number][] = [];
    for (let r = 0; r < density; r++) {
      for (let c = 0; c < density; c++) {
        if (
          (r === activeUnit.start[0] && c === activeUnit.start[1]) ||
          (r === activeUnit.goal[0] && c === activeUnit.goal[1])
        ) {
          continue;
        }
        if (Math.random() < 0.28) {
          randomizedWalls.push([r, c]);
        }
      }
    }
    updateActiveUnit((u) => ({ ...u, walls: randomizedWalls, activePreset: '' }));
    handleAddLog(
      `Randomized grid generated for [${activeUnit.name}] with ${randomizedWalls.length} obstacle cells.`,
      'success'
    );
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
          units={units}
          activeUnit={activeUnit}
          onSelectUnit={(id) => handleSelectUnit(id, false)}
          onQuickAddUnit={() => handleAddUnit()}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex-1 lg:ml-64 min-w-0 pt-16 min-h-screen flex flex-col">
          {activeTab === 'simulator' && (
            <SimulatorTab
              unitId={activeUnit.id}
              unitName={activeUnit.name}
              unitColor={activeUnit.accentColor}
              gridDensity={activeUnit.gridDensity}
              allowDiagonals={activeUnit.allowDiagonals}
              setAllowDiagonals={handleSetAllowDiagonals}
              weight={activeUnit.weight}
              setWeight={handleSetWeight}
              speed={activeUnit.speed}
              setSpeed={handleSetSpeed}
              selectedAlgorithm={activeUnit.selectedAlgorithm}
              setSelectedAlgorithm={handleSetAlgorithm}
              walls={activeUnit.walls}
              setWalls={handleWallsChange}
              start={activeUnit.start}
              setStart={handleStartChange}
              goal={activeUnit.goal}
              setGoal={handleGoalChange}
              onAddLog={handleAddLog}
              logs={activeUnit.logs}
              onClearLogs={handleClearLogs}
            />
          )}

          {activeTab === 'units' && (
            <UnitsTab
              units={units}
              activeUnitId={activeUnit.id}
              onSelectUnit={handleSelectUnit}
              onAddUnit={handleAddUnit}
              onUpdateUnitMeta={handleUpdateUnitMeta}
              onDuplicateUnit={handleDuplicateUnit}
              onResetUnit={handleResetUnitById}
              onDeleteUnit={handleDeleteUnit}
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
              weight={activeUnit.weight}
              walls={activeUnit.walls}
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
