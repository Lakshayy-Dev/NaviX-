import { useRef, useState } from 'react';
import {
  Bot,
  Plus,
  Pencil,
  Copy,
  Trash2,
  RotateCcw,
  Check,
  X,
  ArrowRight,
  Search,
  Download,
  Upload,
} from 'lucide-react';
import { UnitWorkspace } from '../types';
import { DEFAULT_PRESETS } from '../utils/presets';
import { UNIT_ACCENT_COLORS, exportUnitAsJSON, parseImportedUnitJSON } from '../utils/storage';

interface UnitsTabProps {
  units: UnitWorkspace[];
  activeUnitId: string;
  onSelectUnit: (unitId: string, openSimulator?: boolean) => void;
  onAddUnit: (options: {
    name: string;
    role: string;
    accentColor: string;
    presetId: string;
  }) => void;
  onImportUnit: (unit: UnitWorkspace) => void;
  onUpdateUnitMeta: (
    unitId: string,
    patch: { name: string; role: string; accentColor: string }
  ) => void;
  onDuplicateUnit: (unitId: string) => void;
  onResetUnit: (unitId: string) => void;
  onDeleteUnit: (unitId: string) => void;
  onAddLog: (text: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

function UnitMiniMapSVG({ unit }: { unit: UnitWorkspace }) {
  const size = Math.max(1, unit.gridDensity);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-full h-full bg-[#0b0e14]"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`${unit.name} grid preview`}
    >
      <defs>
        <pattern
          id={`unit-grid-${unit.id}`}
          width="3"
          height="3"
          patternUnits="userSpaceOnUse"
        >
          <path d="M 3 0 L 0 0 0 3" fill="none" stroke="#1e2a2e" strokeWidth="0.18" />
        </pattern>
      </defs>
      <rect width={size} height={size} fill={`url(#unit-grid-${unit.id})`} />
      {unit.walls.map(([r, c]) => (
        <rect
          key={`${r}-${c}`}
          x={c}
          y={r}
          width="0.92"
          height="0.92"
          rx="0.12"
          fill="#3f5559"
          stroke={unit.accentColor}
          strokeWidth="0.06"
          strokeOpacity="0.4"
        />
      ))}
      {(unit.weights ?? []).map(([r, c]) => (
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
      <rect
        x={unit.start[1]}
        y={unit.start[0]}
        width="1.2"
        height="1.2"
        rx="0.2"
        fill="#2ae500"
      />
      <rect
        x={unit.goal[1]}
        y={unit.goal[0]}
        width="1.2"
        height="1.2"
        rx="0.2"
        fill="#ffb4ab"
      />
    </svg>
  );
}

const formatAlgoLabel = (alg: UnitWorkspace['selectedAlgorithm']): string => {
  if (alg === 'astar') return 'A*';
  if (alg === 'dijkstra') return 'Dijkstra';
  if (alg === 'bfs') return 'BFS';
  return 'DFS';
};

export default function UnitsTab({
  units,
  activeUnitId,
  onSelectUnit,
  onAddUnit,
  onImportUnit,
  onUpdateUnitMeta,
  onDuplicateUnit,
  onResetUnit,
  onDeleteUnit,
  onAddLog,
}: UnitsTabProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const unitImportRef = useRef<HTMLInputElement | null>(null);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedUnitJSON(text, units.length);
      if (!parsed) {
        onAddLog('Invalid unit .JSON file.', 'error');
        return;
      }
      onImportUnit(parsed);
    } catch {
      onAddLog('Failed to read unit file.', 'error');
    }
  };

  // Create form fields
  const defaultNextName = `UNIT_${String(units.length + 1).padStart(2, '0')}`;
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Precision Planning');
  const [newColor, setNewColor] = useState(
    UNIT_ACCENT_COLORS[units.length % UNIT_ACCENT_COLORS.length]
  );
  const [newPresetId, setNewPresetId] = useState(DEFAULT_PRESETS[0].id);

  // Inline edit fields
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('');
  const [editColor, setEditColor] = useState(UNIT_ACCENT_COLORS[0]);

  const openCreateModal = () => {
    setNewName(`UNIT_${String(units.length + 1).padStart(2, '0')}`);
    setNewRole('Precision Planning');
    setNewColor(UNIT_ACCENT_COLORS[units.length % UNIT_ACCENT_COLORS.length]);
    setNewPresetId(DEFAULT_PRESETS[0].id);
    setShowCreateForm(true);
  };

  const handleCreateSubmit = () => {
    onAddUnit({
      name: newName.trim() || defaultNextName,
      role: newRole.trim() || 'Precision Planning',
      accentColor: newColor,
      presetId: newPresetId,
    });
    setShowCreateForm(false);
  };

  const startEditing = (unit: UnitWorkspace) => {
    setEditingUnitId(unit.id);
    setEditName(unit.name);
    setEditRole(unit.role);
    setEditColor(unit.accentColor);
  };

  const commitEdit = (unitId: string) => {
    const trimmedName = editName.trim();
    if (!trimmedName) return;
    onUpdateUnitMeta(unitId, {
      name: trimmedName,
      role: editRole.trim() || 'Precision Planning',
      accentColor: editColor,
    });
    setEditingUnitId(null);
  };

  const filteredUnits = units.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return u.name.toLowerCase().includes(q) || u.role.toLowerCase().includes(q);
  });

  return (
    <div className="flex-1 p-6 md:p-8 bg-[#10131a] relative text-white">
      <div
        className="absolute inset-0 opacity-5 pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(#00dbe9 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      <div className="max-w-7xl mx-auto space-y-6 relative z-10">
        {/* Header */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#3b494b]/30 pb-4">
          <div>
            <h1 className="font-sans text-2xl font-bold text-white">Fleet Units</h1>
            <p className="font-mono text-[11px] text-[#b9cacb]/80 mt-1">
              Manage multiple independent AGV units — each with its own map, algorithm, settings, and system log.
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {units.length > 3 && (
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#849495] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter units..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-[#1d2026] border border-[#3b494b] rounded-sm font-mono text-xs pl-8 pr-3 py-1.5 text-white placeholder-[#849495] focus:outline-none focus:border-[#00dbe9] w-44"
                />
              </div>
            )}

            <button
              onClick={() => unitImportRef.current?.click()}
              className="flex items-center gap-1.5 border border-[#3b494b] text-[#b9cacb] font-mono font-bold text-xs uppercase tracking-wider px-3 py-2 rounded-sm hover:border-[#00dbe9] hover:text-white transition-all shrink-0"
              title="Import unit from JSON"
            >
              <Upload className="w-3.5 h-3.5" />
              Import
            </button>
            <input
              ref={unitImportRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              onClick={openCreateModal}
              className="flex items-center gap-1.5 bg-[#00dbe9] text-[#002022] font-mono font-bold text-xs uppercase tracking-wider px-4 py-2 rounded-sm hover:bg-[#00f0ff] transition-all shadow-[0_0_15px_rgba(0,219,233,0.25)] shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add Unit
            </button>
          </div>
        </header>

        {/* Create Unit Panel */}
        {showCreateForm && (
          <section className="glass-panel rounded-lg p-5 border border-[#00dbe9]/50 shadow-[0_0_25px_rgba(0,219,233,0.08)]">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-[#3b494b]/30">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#00dbe9]" />
                <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#00dbe9]">
                  Provision New AGV Unit
                </h2>
              </div>
              <button
                onClick={() => setShowCreateForm(false)}
                aria-label="Close new unit form"
                className="text-[#849495] hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block font-mono text-[10px] text-[#b9cacb] uppercase mb-1">
                  Unit Name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateSubmit();
                    if (e.key === 'Escape') setShowCreateForm(false);
                  }}
                  placeholder={defaultNextName}
                  maxLength={24}
                  autoFocus
                  className="w-full bg-[#1d2026] border border-[#3b494b] rounded-sm font-mono text-xs px-3 py-2 text-white focus:outline-none focus:border-[#00dbe9]"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] text-[#b9cacb] uppercase mb-1">
                  Role / Label
                </label>
                <input
                  type="text"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateSubmit();
                    if (e.key === 'Escape') setShowCreateForm(false);
                  }}
                  placeholder="e.g. Pallet Routing"
                  maxLength={32}
                  className="w-full bg-[#1d2026] border border-[#3b494b] rounded-sm font-mono text-xs px-3 py-2 text-white focus:outline-none focus:border-[#00dbe9]"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] text-[#b9cacb] uppercase mb-1">
                  Starting Topology
                </label>
                <select
                  value={newPresetId}
                  onChange={(e) => setNewPresetId(e.target.value)}
                  className="w-full bg-[#1d2026] border border-[#3b494b] rounded-sm font-mono text-xs px-3 py-2 text-white focus:outline-none focus:border-[#00dbe9] cursor-pointer"
                >
                  {DEFAULT_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-mono text-[10px] text-[#b9cacb] uppercase mb-1">
                  Accent Color
                </label>
                <div className="flex items-center gap-2 h-[34px]">
                  {UNIT_ACCENT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setNewColor(color)}
                      aria-label={`Select color ${color}`}
                      className={`w-6 h-6 rounded-full transition-transform ${
                        newColor === color ? 'scale-110 ring-2 ring-white ring-offset-2 ring-offset-[#10131a]' : 'opacity-75 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <button
                onClick={() => setShowCreateForm(false)}
                className="font-mono text-xs uppercase px-4 py-1.5 border border-[#3b494b] text-[#b9cacb] rounded-sm hover:bg-[#32353c]/40 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateSubmit}
                className="font-mono text-xs font-bold uppercase px-4 py-1.5 bg-[#00dbe9] text-[#002022] rounded-sm hover:bg-[#00f0ff] transition-colors flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                Create Unit
              </button>
            </div>
          </section>
        )}

        {/* Fleet Summary Strip */}
        <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] text-[#849495] uppercase">
          <span className="px-2.5 py-1 rounded bg-[#1d2026]/60 border border-[#3b494b]/30 text-[#b9cacb]">
            Total Units: <strong className="text-[#00dbe9]">{units.length}</strong>
          </span>
          <span className="px-2.5 py-1 rounded bg-[#1d2026]/60 border border-[#3b494b]/30 text-[#b9cacb]">
            Active:{' '}
            <strong className="text-white">
              [{units.find((u) => u.id === activeUnitId)?.name ?? '—'}]
            </strong>
          </span>
          <span>Changes auto-save to browser storage</span>
        </div>

        {/* Unit Cards Grid */}
        {filteredUnits.length === 0 ? (
          <div className="glass-panel rounded-lg p-8 text-center font-mono text-xs text-[#849495]">
            No units match &quot;{searchQuery}&quot;.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredUnits.map((unit) => {
              const isActive = unit.id === activeUnitId;
              const isEditing = editingUnitId === unit.id;

              return (
                <article
                  key={unit.id}
                  className={`glass-panel rounded-lg overflow-hidden flex flex-col transition-all ${
                    isActive
                      ? 'border-2 shadow-[0_0_24px_rgba(0,219,233,0.12)]'
                      : 'hover:border-[#849495]/70'
                  }`}
                  style={isActive ? { borderColor: unit.accentColor } : undefined}
                >
                  {/* Mini Map Preview */}
                  <div
                    className="h-32 relative border-b border-[#3b494b]/30 cursor-pointer"
                    onClick={() => onSelectUnit(unit.id, true)}
                  >
                    <UnitMiniMapSVG unit={unit} />
                    {isActive && (
                      <div
                        className="absolute top-2 right-2 bg-[#0b0e14]/90 px-2 py-0.5 rounded border font-mono text-[9px] font-bold flex items-center gap-1"
                        style={{ borderColor: unit.accentColor, color: unit.accentColor }}
                      >
                        <Check className="w-2.5 h-2.5" />
                        ACTIVE
                      </div>
                    )}
                    <div className="absolute bottom-2 left-2 bg-[#0b0e14]/85 px-2 py-0.5 rounded border border-[#3b494b]/40 font-mono text-[9px] text-[#b9cacb]">
                      {unit.gridDensity}×{unit.gridDensity} • {formatAlgoLabel(unit.selectedAlgorithm)}
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 flex flex-col gap-4 flex-1">
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit(unit.id);
                            if (e.key === 'Escape') setEditingUnitId(null);
                          }}
                          maxLength={24}
                          autoFocus
                          className="w-full bg-[#0b0e14] border border-[#00dbe9] rounded-sm font-mono text-xs px-2.5 py-1.5 text-white focus:outline-none"
                          placeholder="Unit name"
                        />
                        <input
                          type="text"
                          value={editRole}
                          onChange={(e) => setEditRole(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit(unit.id);
                            if (e.key === 'Escape') setEditingUnitId(null);
                          }}
                          maxLength={32}
                          className="w-full bg-[#0b0e14] border border-[#3b494b] rounded-sm font-mono text-[11px] px-2.5 py-1 text-[#b9cacb] focus:outline-none focus:border-[#00dbe9]"
                          placeholder="Role / label"
                        />
                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-center gap-1.5">
                            {UNIT_ACCENT_COLORS.map((color) => (
                              <button
                                key={color}
                                type="button"
                                onClick={() => setEditColor(color)}
                                aria-label={`Pick color ${color}`}
                                className={`w-5 h-5 rounded-full ${
                                  editColor === color ? 'ring-2 ring-white ring-offset-1 ring-offset-[#1d2026]' : 'opacity-70 hover:opacity-100'
                                }`}
                                style={{ backgroundColor: color }}
                              />
                            ))}
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => setEditingUnitId(null)}
                              aria-label="Cancel rename"
                              className="p-1 rounded-sm border border-[#3b494b] text-[#b9cacb] hover:text-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => commitEdit(unit.id)}
                              aria-label="Save rename"
                              className="p-1 rounded-sm bg-[#2ae500] text-black hover:bg-[#4dff26]"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3">
                        <div
                          className="w-10 h-10 rounded-full bg-[#32353c] flex items-center justify-center border shrink-0"
                          style={{ borderColor: `${unit.accentColor}88` }}
                        >
                          <Bot className="w-5 h-5" style={{ color: unit.accentColor }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-sans font-semibold text-white text-base leading-tight truncate">
                            [{unit.name}]
                          </h3>
                          <p className="font-mono text-[10px] tracking-wider text-[#b9cacb]/70 uppercase truncate mt-0.5">
                            {unit.role}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Quick Telemetry Meta */}
                    <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
                      <div className="bg-[#0b0e14]/70 border border-[#3b494b]/30 rounded-sm p-2 text-center">
                        <span className="block text-[8px] text-[#849495] uppercase">Walls</span>
                        <span className="text-white font-bold">{unit.walls.length}</span>
                      </div>
                      <div className="bg-[#0b0e14]/70 border border-[#3b494b]/30 rounded-sm p-2 text-center">
                        <span className="block text-[8px] text-[#849495] uppercase">Move</span>
                        <span className="text-white font-bold">
                          {unit.allowDiagonals ? '8-WAY' : '4-WAY'}
                        </span>
                      </div>
                      <div className="bg-[#0b0e14]/70 border border-[#3b494b]/30 rounded-sm p-2 text-center">
                        <span className="block text-[8px] text-[#849495] uppercase">Weight</span>
                        <span className="text-white font-bold">{unit.weight.toFixed(1)}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-auto pt-3 border-t border-[#3b494b]/30 flex items-center justify-between gap-2">
                      <button
                        onClick={() => onSelectUnit(unit.id, true)}
                        className="flex-1 flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider py-1.5 px-2.5 rounded-sm border transition-colors"
                        style={
                          isActive
                            ? {
                                backgroundColor: `${unit.accentColor}22`,
                                borderColor: unit.accentColor,
                                color: unit.accentColor,
                              }
                            : {
                                borderColor: 'rgba(59, 73, 75, 0.8)',
                                color: '#b9cacb',
                              }
                        }
                      >
                        {isActive ? 'Open Simulator' : 'Activate'}
                        <ArrowRight className="w-3 h-3" />
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEditing(unit)}
                          title="Rename / edit unit"
                          className="p-1.5 rounded-sm text-[#b9cacb] hover:text-[#00f0ff] hover:bg-[#32353c] transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => exportUnitAsJSON(unit)}
                          title="Export unit as JSON"
                          className="p-1.5 rounded-sm text-[#b9cacb] hover:text-[#00f0ff] hover:bg-[#32353c] transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDuplicateUnit(unit.id)}
                          title="Duplicate unit"
                          className="p-1.5 rounded-sm text-[#b9cacb] hover:text-[#00f0ff] hover:bg-[#32353c] transition-colors"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onResetUnit(unit.id)}
                          title="Reset unit to warehouse preset"
                          className="p-1.5 rounded-sm text-[#b9cacb] hover:text-amber-300 hover:bg-[#32353c] transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteUnit(unit.id)}
                          disabled={units.length <= 1}
                          title={units.length <= 1 ? 'Cannot delete the last unit' : 'Delete unit'}
                          className="p-1.5 rounded-sm text-[#b9cacb] hover:text-red-400 hover:bg-[#32353c] transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
