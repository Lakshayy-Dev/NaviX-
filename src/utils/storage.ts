import { LogEntry, PresetConfig, SavedState, UnitWorkspace } from '../types';
import { BASE_GRID_DENSITY, DEFAULT_PRESETS } from './presets';

const STORAGE_KEY = 'navix_saved_states';
const UNITS_STORAGE_KEY = 'navix_units_v1';
const ACTIVE_UNIT_KEY = 'navix_active_unit_id';

export const UNIT_ACCENT_COLORS = [
  '#00dbe9', // Cyan
  '#2ae500', // Neon Green
  '#ffb4ab', // Coral
  '#38bdf8', // Sky Blue
  '#facc15', // Amber
  '#c084fc', // Violet
];

export const createInitialUnitLogs = (unitName: string, presetName = 'Warehouse Layout'): LogEntry[] => {
  const timeStr = new Date().toTimeString().split(' ')[0];
  return [
    {
      id: `log_init_${Date.now()}_1`,
      text: `Initiating ${unitName} orchestration module v2.4.0... OK`,
      type: 'info',
      timestamp: timeStr,
    },
    {
      id: `log_preset_${Date.now()}_2`,
      text: `Loaded topology preset: ${presetName}`,
      type: 'info',
      timestamp: timeStr,
    },
    {
      id: `log_wait_${Date.now()}_3`,
      text: 'Awaiting pathfinding solver initialization...',
      type: 'info',
      timestamp: timeStr,
    },
  ];
};

export const createUnitWorkspace = (options?: {
  name?: string;
  role?: string;
  accentColor?: string;
  preset?: PresetConfig;
  existingCount?: number;
}): UnitWorkspace => {
  const preset = options?.preset ?? DEFAULT_PRESETS[0];
  const nextNum = (options?.existingCount ?? 0) + 1;
  const name = (options?.name?.trim() || `UNIT_${String(nextNum).padStart(2, '0')}`).toUpperCase();
  const accentColor =
    options?.accentColor || UNIT_ACCENT_COLORS[(nextNum - 1) % UNIT_ACCENT_COLORS.length];

  return {
    id: `unit_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    role: options?.role?.trim() || 'Precision Planning',
    accentColor,
    createdAt: new Date().toISOString().replace('T', ' ').substring(0, 19),
    gridDensity: BASE_GRID_DENSITY,
    allowDiagonals: true,
    weight: 1.0,
    speed: 50,
    selectedAlgorithm: 'astar',
    activePreset: preset.id,
    start: [preset.start[0], preset.start[1]],
    goal: [preset.goal[0], preset.goal[1]],
    walls: preset.walls.map(([r, c]) => [r, c] as [number, number]),
    logs: createInitialUnitLogs(name, preset.name),
  };
};

export const loadUnitsFromStorage = (): { units: UnitWorkspace[]; activeUnitId: string } => {
  try {
    const raw = localStorage.getItem(UNITS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.id && parsed[0]?.name) {
        const storedActiveId = localStorage.getItem(ACTIVE_UNIT_KEY);
        const validActiveId =
          storedActiveId && parsed.some((u: UnitWorkspace) => u.id === storedActiveId)
            ? storedActiveId
            : parsed[0].id;
        return { units: parsed, activeUnitId: validActiveId };
      }
    }
  } catch {
    // Fall back to default UNIT_01
  }

  const defaultUnit = createUnitWorkspace({
    name: 'UNIT_01',
    role: 'Precision Planning',
    accentColor: UNIT_ACCENT_COLORS[0],
    preset: DEFAULT_PRESETS[0],
    existingCount: 0,
  });
  return { units: [defaultUnit], activeUnitId: defaultUnit.id };
};

export const persistUnitsToStorage = (units: UnitWorkspace[], activeUnitId: string): void => {
  try {
    localStorage.setItem(UNITS_STORAGE_KEY, JSON.stringify(units));
    localStorage.setItem(ACTIVE_UNIT_KEY, activeUnitId);
  } catch {
    // Ignore storage quota/privacy failures
  }
};

export const getSavedStates = (): SavedState[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return getInitialDefaultStates();
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) return getInitialDefaultStates();
    return parsed;
  } catch {
    return getInitialDefaultStates();
  }
};

export const saveState = (newState: Omit<SavedState, 'id' | 'timestamp'>): { state: SavedState; persisted: boolean } => {
  const states = getSavedStates();
  const stateToSave: SavedState = {
    ...newState,
    id: `state_${Date.now()}`,
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
  };
  states.push(stateToSave);
  let persisted = true;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(states));
  } catch {
    persisted = false;
  }
  return { state: stateToSave, persisted };
};

export const deleteState = (id: string): SavedState[] => {
  const states = getSavedStates();
  const filtered = states.filter((s) => s.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch {
    // Ignore storage write failures in restricted environments
  }
  return filtered;
};

const getInitialDefaultStates = (): SavedState[] => {
  return [
    {
      id: 'auto_save_01',
      name: 'Auto-Save_01',
      timestamp: '2026-10-24 14:32:01',
      gridDensity: 30,
      speed: 'med',
      start: [5, 5],
      goal: [25, 25],
      walls: [
        [15, 5], [15, 6], [15, 7], [15, 8], [15, 9], [15, 10], [15, 11], [15, 12], [15, 13], [15, 14],
        [6, 15], [7, 15], [8, 15], [9, 15], [10, 15], [11, 15], [12, 15], [13, 15], [14, 15], [15, 15],
        [16, 15], [17, 15], [18, 15], [19, 15], [20, 15], [21, 15], [22, 15], [23, 15], [24, 15],
      ],
    },
    {
      id: 'manual_config_v2',
      name: 'Manual_Config_V2',
      timestamp: '2026-10-23 09:15:44',
      gridDensity: 30,
      speed: 'slow',
      start: [2, 2],
      goal: [27, 27],
      walls: [
        [5, 5], [5, 6], [5, 7], [6, 5], [7, 5],
        [25, 23], [25, 24], [25, 25], [24, 25], [23, 25],
      ],
    },
  ];
};

export const exportStateAsJSON = (state: Omit<SavedState, 'id' | 'timestamp'>) => {
  const jsonStr = JSON.stringify(state, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `navix_config_${state.name ? state.name.toLowerCase().replace(/\s+/g, '_') : 'preset'}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const exportGridAsPNG = (
  gridDensity: number,
  walls: [number, number][],
  start: [number, number],
  goal: [number, number],
  name = 'navix_grid'
) => {
  const cellSize = 24;
  const gap = 1;
  const padding = 20;
  const boardSize = gridDensity * cellSize + (gridDensity + 1) * gap;
  const totalSize = boardSize + padding * 2;

  const canvas = document.createElement('canvas');
  canvas.width = totalSize;
  canvas.height = totalSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#10131a';
  ctx.fillRect(0, 0, totalSize, totalSize);

  ctx.fillStyle = '#3b494b';
  ctx.fillRect(padding - 1, padding - 1, boardSize + 2, boardSize + 2);

  const wallSet = new Set(walls.map(([r, c]) => `${r},${c}`));

  for (let r = 0; r < gridDensity; r++) {
    for (let c = 0; c < gridDensity; c++) {
      const x = padding + gap + c * (cellSize + gap);
      const y = padding + gap + r * (cellSize + gap);

      if (r === start[0] && c === start[1]) {
        ctx.fillStyle = '#2ae500';
      } else if (r === goal[0] && c === goal[1]) {
        ctx.fillStyle = '#ffb4ab';
      } else if (wallSet.has(`${r},${c}`)) {
        ctx.fillStyle = '#32353c';
      } else {
        ctx.fillStyle = '#1d2026';
      }
      ctx.fillRect(x, y, cellSize, cellSize);
    }
  }

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name.toLowerCase().replace(/\s+/g, '_')}_${gridDensity}x${gridDensity}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 'image/png');
};
