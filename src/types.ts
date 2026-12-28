export type AlgorithmType = 'astar' | 'dijkstra' | 'bfs' | 'dfs';

export type CellType = 'empty' | 'wall' | 'weight' | 'start' | 'goal' | 'visited' | 'path';

export interface GridCell {
  r: number;
  c: number;
  type: CellType;
  visitedOrder?: number;
  isPath?: boolean;
}

export type ActiveTab = 'simulator' | 'fleet' | 'units' | 'settings' | 'comparison' | 'guides';

export type DrawMode = 'erase' | 'wall' | 'weight' | 'start' | 'goal';

export type MazeType = 'random' | 'backtracker' | 'division' | 'spiral';

export type SpeedMode = 'slow' | 'med' | 'fast';

export type SidebarMode = 'open' | 'autohide' | 'hidden';

export type ExportFormatValue = 'json' | 'png';

export interface PresetConfig {
  id: string;
  name: string;
  description: string;
  imageAlt: string;
  walls: [number, number][];
  weights?: [number, number][];
  start: [number, number];
  goal: [number, number];
  isActive?: boolean;
  imageGridStyle?: string;
}

export interface SavedState {
  id: string;
  name: string;
  timestamp: string;
  gridDensity: number;
  speed: SpeedMode;
  walls: [number, number][];
  weights?: [number, number][];
  start: [number, number];
  goal: [number, number];
}

export interface TelemetryData {
  status: 'IDLE' | 'PATHING' | 'FINISHED' | 'NO_PATH';
  timeMs: number;
  pathLength: number;
  nodesVisited: number;
  turns: number;
  pathCost: number;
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
  pathCost: number;
  turns: number;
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
  penalizeTurns: boolean;
  weight: number;
  speed: number;
  selectedAlgorithm: AlgorithmType;
  activePreset: string;
  start: [number, number];
  goal: [number, number];
  walls: [number, number][];
  weights: [number, number][];
  logs: LogEntry[];
}
