import { SavedState } from '../types';

const STORAGE_KEY = 'navix_saved_states';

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
