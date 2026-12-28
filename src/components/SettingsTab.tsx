import { useRef, useState } from 'react';
import { Sliders, Save, Download, Upload, Trash2, Map, Plus, Info, Check } from 'lucide-react';
import { SavedState, PresetConfig, SpeedMode } from '../types';
import { BASE_GRID_DENSITY, DEFAULT_PRESETS, scaleTopologyToDensity } from '../utils/presets';
import {
  getSavedStates,
  saveState,
  deleteState,
  exportStateAsJSON,
  exportGridAsPNG,
  parseImportedConfigJSON,
} from '../utils/storage';

interface SettingsTabProps {
  gridDensity: number;
  onChangeGridDensity: (d: number) => void;
  onApplyDensityDirect: (d: number) => void;
  speed: SpeedMode;
  setSpeed: (s: SpeedMode) => void;
  walls: [number, number][];
  setWalls: (w: [number, number][]) => void;
  weights: [number, number][];
  setWeights: (w: [number, number][]) => void;
  start: [number, number];
  setStart: (s: [number, number]) => void;
  goal: [number, number];
  setGoal: (g: [number, number]) => void;
  activePreset: string;
  setActivePreset: (id: string) => void;
  onAddLog: (text: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

function PresetPreviewSVG({ preset }: { preset: PresetConfig }) {
  return (
    <svg
      viewBox={`0 0 ${BASE_GRID_DENSITY} ${BASE_GRID_DENSITY}`}
      className="w-full h-full bg-[#0b0e14]"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={preset.imageAlt}
    >
      <defs>
        <pattern id={`grid-${preset.id}`} width="3" height="3" patternUnits="userSpaceOnUse">
          <path d="M 3 0 L 0 0 0 3" fill="none" stroke="#1e2a2e" strokeWidth="0.18" />
        </pattern>
      </defs>
      <rect width={BASE_GRID_DENSITY} height={BASE_GRID_DENSITY} fill={`url(#grid-${preset.id})`} />
      {preset.walls.map(([r, c]) => (
        <rect
          key={`${r}-${c}`}
          x={c}
          y={r}
          width="0.92"
          height="0.92"
          rx="0.12"
          fill="#3f5559"
          stroke="#00dbe9"
          strokeWidth="0.06"
          strokeOpacity="0.45"
        />
      ))}
      {(preset.weights ?? []).map(([r, c]) => (
        <rect
          key={`w-${r}-${c}`}
          x={c}
          y={r}
          width="0.92"
          height="0.92"
          rx="0.1"
          fill="#f59e0b"
          fillOpacity="0.45"
        />
      ))}
      <rect x={preset.start[1]} y={preset.start[0]} width="1.1" height="1.1" rx="0.2" fill="#2ae500" />
      <rect x={preset.goal[1]} y={preset.goal[0]} width="1.1" height="1.1" rx="0.2" fill="#ffb4ab" />
    </svg>
  );
}

export default function SettingsTab({
  gridDensity,
  onChangeGridDensity,
  onApplyDensityDirect,
  speed,
  setSpeed,
  walls,
  setWalls,
  weights,
  setWeights,
  start,
  setStart,
  goal,
  setGoal,
  activePreset,
  setActivePreset,
  onAddLog,
}: SettingsTabProps) {
  const [exportFormat, setExportFormat] = useState<'json' | 'png'>('json');
  const [savedStates, setSavedStates] = useState<SavedState[]>(getSavedStates());
  const [newStateName, setNewStateName] = useState<string>('');
  const [showSaveDialog, setShowSaveDialog] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleLoadPreset = (preset: PresetConfig) => {
    const scaled =
      gridDensity === BASE_GRID_DENSITY
        ? {
            walls: preset.walls,
            weights: preset.weights ?? [],
            start: preset.start,
            goal: preset.goal,
          }
        : scaleTopologyToDensity(
            preset.walls,
            preset.start,
            preset.goal,
            BASE_GRID_DENSITY,
            gridDensity,
            preset.weights ?? []
          );

    setActivePreset(preset.id);
    setWalls(scaled.walls);
    setWeights(scaled.weights);
    setStart(scaled.start);
    setGoal(scaled.goal);
    onAddLog(
      `System topology preset loaded: ${preset.name}${gridDensity !== BASE_GRID_DENSITY ? ` (scaled to ${gridDensity}x${gridDensity})` : ''}`,
      'success'
    );
  };

  const handleCommitState = () => {
    if (!newStateName.trim()) {
      onAddLog('Specify a configuration name before saving.', 'error');
      return;
    }

    const { state: saved, persisted } = saveState({
      name: newStateName.trim(),
      gridDensity,
      speed,
      walls,
      weights,
      start,
      goal,
    });

    setSavedStates(getSavedStates());
    setNewStateName('');
    setShowSaveDialog(false);
    if (persisted) {
      onAddLog(`Active simulation committed to local slot: ${saved.name}`, 'success');
    } else {
      onAddLog('Could not persist to browser storage (quota or privacy restriction).', 'warning');
    }
  };

  const handleLoadState = (state: SavedState) => {
    const safeDensity = Math.max(15, Math.min(40, state.gridDensity || BASE_GRID_DENSITY));
    const scaled = scaleTopologyToDensity(
      state.walls || [],
      state.start || [1, 1],
      state.goal || [safeDensity - 2, safeDensity - 2],
      state.gridDensity || BASE_GRID_DENSITY,
      safeDensity,
      state.weights || []
    );
    onApplyDensityDirect(safeDensity);
    setSpeed(state.speed || 'med');
    setWalls(scaled.walls);
    setWeights(scaled.weights);
    setStart(scaled.start);
    setGoal(scaled.goal);
    setActivePreset('');
    onAddLog(`Saved configuration loaded from slot: ${state.name}`, 'info');
  };

  const handleDeleteState = (id: string, name: string) => {
    const updated = deleteState(id);
    setSavedStates(updated);
    onAddLog(`State snapshot purged from local slot: ${name}`, 'warning');
  };

  const handleExportFile = () => {
    if (exportFormat === 'png') {
      exportGridAsPNG(gridDensity, walls, start, goal, activePreset || 'navix_grid', weights);
      onAddLog(`Exported ${gridDensity}x${gridDensity} grid snapshot as .PNG.`, 'success');
      return;
    }

    exportStateAsJSON({
      name: activePreset || 'Manual_Configuration',
      gridDensity,
      speed,
      walls,
      weights,
      start,
      goal,
    });
    onAddLog('Exported simulation configuration as .JSON.', 'info');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedConfigJSON(text);
      if (!imported) {
        onAddLog('Invalid .JSON config file. Check format and try again.', 'error');
        return;
      }
      onApplyDensityDirect(imported.gridDensity);
      setSpeed(imported.speed);
      setWalls(imported.walls);
      setWeights(imported.weights ?? []);
      setStart(imported.start);
      setGoal(imported.goal);
      setActivePreset('');
      onAddLog(
        `Imported configuration "${imported.name}" (${imported.gridDensity}x${imported.gridDensity}).`,
        'success'
      );
    } catch {
      onAddLog('Failed to read selected file.', 'error');
    }
  };

  return (
    <div className="flex-1 p-6 md:p-8 relative bg-[#10131a] text-white">
      {/* Background Dots Texture */}
      <div
        className="absolute inset-0 opacity-5 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#00dbe9 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      <div className="max-w-7xl mx-auto space-y-6 relative z-10">
        {/* Page Header */}
        <div className="flex flex-col gap-2 mb-6 border-b border-[#3b494b]/30 pb-3">
          <h2 className="font-sans text-2xl font-semibold text-[#00dbe9] tracking-tight">
            Configuration Parameters
          </h2>
          <p className="font-mono text-[10px] text-[#b9cacb]/80 uppercase">
            [MODULE: SETTINGS_PRESETS]
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-5 space-y-6">
            {/* System Preferences */}
            <div className="glass-panel rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#3b494b]/30">
                <Sliders className="w-4 h-4 text-[#00dbe9]" />
                <h3 className="font-mono text-xs font-semibold tracking-wider text-white uppercase">
                  [SYS_PREFS] Environment
                </h3>
              </div>

              <div className="space-y-4">
                {/* Grid Density */}
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="font-mono text-xs text-[#b9cacb]">Grid Density</label>
                    <span className="font-mono text-xs text-[#00dbe9] bg-[#00f0ff]/10 px-2 py-0.5 rounded">
                      {gridDensity}×{gridDensity}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="15"
                    max="40"
                    step="5"
                    value={gridDensity}
                    onChange={(e) => onChangeGridDensity(parseInt(e.target.value, 10))}
                    className="w-full"
                  />
                  <div className="flex justify-between font-mono text-[9px] text-[#849495] mt-1">
                    <span>15</span>
                    <span>20</span>
                    <span>25</span>
                    <span>30</span>
                    <span>35</span>
                    <span>40</span>
                  </div>
                </div>

                {/* Playback Speed */}
                <div>
                  <label className="font-mono text-xs text-[#b9cacb] block mb-2">
                    Playback Speed
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['slow', 'med', 'fast'] as SpeedMode[]).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => {
                          setSpeed(mode);
                          onAddLog(`Playback speed preset set to: ${mode.toUpperCase()}`, 'info');
                        }}
                        className={`py-1.5 font-mono text-xs uppercase tracking-wider rounded-sm border transition-all ${
                          speed === mode
                            ? 'bg-[#00f0ff]/20 border-[#00dbe9] text-[#00f0ff] shadow-[0_0_8px_rgba(0,219,233,0.3)]'
                            : 'bg-[#32353c]/50 border-[#3b494b] text-[#b9cacb] hover:border-[#00dbe9] hover:text-white'
                        }`}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Export Config */}
                <div>
                  <label className="font-mono text-xs text-[#b9cacb] block mb-2">
                    Export Format
                  </label>
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input
                        type="radio"
                        name="export"
                        checked={exportFormat === 'json'}
                        onChange={() => setExportFormat('json')}
                        className="form-radio bg-[#1d2026] border-[#3b494b] text-[#00dbe9] focus:ring-[#00dbe9]"
                      />
                      <span className="font-mono text-xs text-[#b9cacb] group-hover:text-[#00f0ff] transition-colors">
                        .JSON Package
                      </span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer group">
                      <input
                        type="radio"
                        name="export"
                        checked={exportFormat === 'png'}
                        onChange={() => setExportFormat('png')}
                        className="form-radio bg-[#1d2026] border-[#3b494b] text-[#00dbe9] focus:ring-[#00dbe9]"
                      />
                      <span className="font-mono text-xs text-[#b9cacb] group-hover:text-[#00f0ff] transition-colors">
                        .PNG Snapshot
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2 mt-4">
                    <button
                      onClick={handleExportFile}
                      className="flex items-center justify-center gap-2 border border-[#3b494b] py-2 font-mono text-xs font-bold uppercase tracking-wider rounded-sm text-[#00dbe9] hover:bg-[#32353c] hover:text-white transition-all shadow-[0_0_10px_rgba(0,219,233,0.1)]"
                    >
                      <Download className="w-4 h-4" />
                      Export {exportFormat.toUpperCase()}
                    </button>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center justify-center gap-2 border border-[#3b494b] py-2 font-mono text-xs font-bold uppercase tracking-wider rounded-sm text-[#b9cacb] hover:border-[#00dbe9] hover:text-white transition-all"
                    >
                      <Upload className="w-4 h-4" />
                      Import JSON
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Persistence Slots */}
            <div className="glass-panel rounded-lg p-5">
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#3b494b]/30">
                <Save className="w-4 h-4 text-[#2ff801]" />
                <h3 className="font-mono text-xs font-semibold tracking-wider text-white uppercase">
                  [LOCAL_DB] State Mgmt
                </h3>
              </div>

              <div className="space-y-3">
                {savedStates.length === 0 && (
                  <p className="font-mono text-[11px] text-[#849495] text-center py-4">
                    No saved states yet.
                  </p>
                )}

                {savedStates.map((state) => (
                  <div
                    key={state.id}
                    className="flex justify-between items-center p-2.5 bg-[#191c22] border border-[#3b494b]/30 rounded-sm hover:border-[#00dbe9]/50 transition-all"
                  >
                    <div className="min-w-0">
                      <span className="block font-mono text-xs font-bold text-[#dbfcff] truncate">
                        {state.name}
                      </span>
                      <span className="block text-[9px] font-mono text-[#849495] mt-0.5 opacity-80">
                        {state.gridDensity}×{state.gridDensity} • {state.timestamp}
                      </span>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={() => handleLoadState(state)}
                        className="p-1.5 rounded-sm text-[#b9cacb] hover:text-[#00dbe9] hover:bg-[#32353c] transition-colors"
                        title="Load configuration"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteState(state.id, state.name)}
                        className="p-1.5 rounded-sm text-[#b9cacb] hover:text-red-400 hover:bg-[#32353c] transition-colors"
                        title="Delete slot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {showSaveDialog ? (
                  <div className="mt-4 p-3 bg-[#0b0e14] rounded border border-[#3b494b] space-y-3">
                    <label className="block font-mono text-[10px] text-[#b9cacb] uppercase">
                      Slot Configuration Key:
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. My_Custom_Map"
                      value={newStateName}
                      onChange={(e) => setNewStateName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCommitState();
                        if (e.key === 'Escape') setShowSaveDialog(false);
                      }}
                      autoFocus
                      className="w-full bg-[#1d2026] border border-[#3b494b] rounded-sm text-xs py-1.5 px-3 text-white focus:outline-none focus:border-[#00dbe9]"
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => setShowSaveDialog(false)}
                        className="font-mono text-[9px] uppercase px-3 py-1 bg-transparent text-[#b9cacb] rounded-sm border border-[#3b494b]"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleCommitState}
                        className="font-mono text-[9px] uppercase px-3 py-1 bg-[#2ae500] text-black font-bold rounded-sm"
                      >
                        Save Slot
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowSaveDialog(true)}
                    className="w-full mt-2 border border-dashed border-[#2ff801] text-[#2ff801] py-2 font-mono text-xs font-bold uppercase tracking-wider rounded-sm hover:bg-[#2ff801]/10 transition-colors flex justify-center items-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    Commit Current State
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Presets */}
          <div className="lg:col-span-7">
            <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#3b494b]/30">
              <Map className="w-4 h-4 text-[#00dbe9]" />
              <h3 className="font-mono text-xs font-semibold tracking-wider text-white uppercase">
                [TOPOLOGY] Standard Presets
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {DEFAULT_PRESETS.map((preset) => {
                const isSelected = activePreset === preset.id;

                return (
                  <div
                    key={preset.id}
                    onClick={() => handleLoadPreset(preset)}
                    className={`glass-panel cursor-pointer rounded-lg overflow-hidden group shadow-[0_0_15px_rgba(0,0,0,0.3)] transition-all ${
                      isSelected
                        ? 'border-[#00dbe9] shadow-[inset_1px_1px_0_rgba(255,255,255,0.1),inset_-1px_-1px_0_rgba(0,219,233,0.3)] border-2'
                        : 'hover:border-[#849495] hover:bg-[#32353c]/30'
                    }`}
                  >
                    <div className="h-36 bg-[#0b0e14] relative overflow-hidden border-b border-[#3b494b]/30">
                      <PresetPreviewSVG preset={preset} />

                      {isSelected && (
                        <div className="absolute top-2 right-2 bg-[#0b0e14]/90 px-2 py-0.5 rounded border border-[#00dbe9]">
                          <span className="font-mono text-[9px] text-[#00dbe9] flex items-center gap-0.5 font-bold">
                            <Check className="w-2.5 h-2.5" />
                            ACTIVE
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="p-4">
                      <h4
                        className={`font-mono text-xs font-bold mb-1 ${
                          isSelected ? 'text-[#00dbe9]' : 'text-white'
                        }`}
                      >
                        {preset.name}
                      </h4>
                      <p className="font-mono text-[11px] leading-tight text-[#b9cacb]/80">
                        {preset.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 p-4 bg-[#191c22]/40 rounded border border-[#3b494b]/20 flex items-start gap-3">
              <Info className="w-5 h-5 text-[#00dbe9] shrink-0 mt-0.5" />
              <p className="font-mono text-[10px] text-[#b9cacb] leading-relaxed">
                Platform presets map spatial layouts directly to the active pathfinding viewport. Resizing grid density scales start, goal, and obstacle coordinates proportionally while keeping them inside grid bounds.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
