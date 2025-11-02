export type CellType = 'free' | 'wall' | 'weighted';

export type HeuristicType = 'manhattan' | 'euclidean' | 'octile' | 'weighted';

export type AlgorithmType = 'astar' | 'dijkstra';

export interface Cell {
  cell_type: CellType;
  weight: number;
}

export interface Grid {
  width: number;
  height: number;
  cells: Cell[];
  start: [number, number];
  goal: [number, number];
}

export interface RunConfig {
  algorithm: AlgorithmType;
  heuristic: HeuristicType;
  diagonal_allowed: boolean;
  weight_factor: number;
}

export interface PathStep {
  x: number;
  y: number;
  g: number;
  h: number;
  f: number;
}

export interface RunResult {
  path: Array<[number, number]>;
  path_length: number;
  path_cost: number;
  visited: Array<[number, number]>;
  visited_count: number;
  expansions: number;
  runtime_ms: number;
  peak_open_set_size: number;
  steps: PathStep[];
  success: boolean;
}

export type ToolType = 'wall' | 'weight' | 'erase' | 'start' | 'goal';

export type PresetType = 'maze' | 'open' | 'obstacles' | 'weighted' | 'corridor';

export interface BenchmarkComparison {
  rust: RunResult | null;
  javascript: RunResult | null;
}

export interface TypedGridData {
  cellTypes: Uint8Array;
  weights: Float64Array;
  width: number;
  height: number;
  start: [number, number];
  goal: [number, number];
}

export interface BenchmarkStats {
  runs: number[];
  median: number;
  average: number;
  min: number;
  max: number;
}

export interface TimedBenchmarkResult {
  runs: number;
  grid: { width: number; height: number };
  rust: BenchmarkStats | null;
  javascript: BenchmarkStats | null;
  timestamp: string;
}

