export type AlgorithmType = 'astar' | 'dijkstra' | 'bfs' | 'dfs';

export type CellType = 'empty' | 'wall' | 'start' | 'goal' | 'visited' | 'path';

export interface GridCell {
  r: number;
  c: number;
  type: CellType;
  visitedOrder?: number; // order of visit for visualization step-by-step
  isPath?: boolean;
}

export type ActiveTab = 'simulator' | 'units' | 'settings' | 'comparison' | 'guides';

export type DrawMode = 'erase' | 'wall' | 'start' | 'goal';

export type SpeedMode = 'slow' | 'med' | 'fast';

export type ExportFormatValue = 'json' | 'png';

export interface PresetConfig {
  id: string;
  name: string;
  description: string;
  imageAlt: string;
  walls: [number, number][]; // coordinates of walls
  start: [number, number];
  goal: [number, number];
  isActive?: boolean;
  imageGridStyle?: string; // fallback if image not loaded or for design look
}

export interface SavedState {
  id: string;
  name: string;
  timestamp: string;
  gridDensity: number;
  speed: SpeedMode;
  walls: [number, number][];
  start: [number, number];
  goal: [number, number];
}

export interface TelemetryData {
  status: 'IDLE' | 'PATHING' | 'FINISHED' | 'NO_PATH';
  timeMs: number;
  pathLength: number;
  nodesVisited: number;
}

export interface LogEntry {
  id: string;
  text: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
}

export interface AlgorithmMetrics {
  name: string;
  type: AlgorithmType | 'rrt';
  pathLength: number;
  nodesVisited: number;
  execTimeMs: number;
  successRate: number;
  efficiencyScore: number;
  status: 'OPTIMAL' | 'STABLE' | 'INEFFICIENT' | 'SUBOPTIMAL' | 'FASTEST';
}

export interface UnitWorkspace {
  id: string;
  name: string;
  role: string;
  accentColor: string;
  createdAt: string;
  gridDensity: number;
  allowDiagonals: boolean;
  weight: number;
  speed: number;
  selectedAlgorithm: AlgorithmType;
  activePreset: string;
  start: [number, number];
  goal: [number, number];
  walls: [number, number][];
  logs: LogEntry[];
}
