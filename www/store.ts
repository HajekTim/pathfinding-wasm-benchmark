import { create } from 'zustand';
import type { Grid, RunConfig, ToolType, AlgorithmType, HeuristicType, BenchmarkComparison } from './types';

interface AppState {
  // Grid state
  grid: Grid;
  setGrid: (grid: Grid) => void;
  resizeGrid: (width: number, height: number) => void;
  updateCell: (x: number, y: number, cellType: 'free' | 'wall' | 'weighted', weight?: number) => void;
  setStart: (x: number, y: number) => void;
  setGoal: (x: number, y: number) => void;
  
  // Tool state
  currentTool: ToolType;
  setCurrentTool: (tool: ToolType) => void;
  
  // Run config
  config: RunConfig;
  setAlgorithm: (algorithm: AlgorithmType) => void;
  setHeuristic: (heuristic: HeuristicType) => void;
  setDiagonalAllowed: (allowed: boolean) => void;
  setWeightFactor: (factor: number) => void;
  
  // Results
  results: BenchmarkComparison;
  setResults: (results: BenchmarkComparison) => void;
  
  // Animation state
  isAnimating: boolean;
  animationSpeed: number;
  currentStep: number;
  setIsAnimating: (animating: boolean) => void;
  setAnimationSpeed: (speed: number) => void;
  setCurrentStep: (step: number | ((prev: number) => number)) => void;
  metricsBenchmarkRunning: boolean;
  setMetricsBenchmarkRunning: (running: boolean) => void;
  
  // UI state
  showComparison: boolean;
  setShowComparison: (show: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  // Initial grid: 100x60
  grid: createEmptyGrid(100, 60),
  
  setGrid: (grid) => set({ grid }),

  resizeGrid: (width, height) =>
    set(() => {
      const grid = createEmptyGrid(width, height);
      return { grid };
    }),
  
  updateCell: (x, y, cellType, weight = 1.0) =>
    set((state) => {
      const newGrid = { ...state.grid };
      const index = y * newGrid.width + x;
      newGrid.cells = [...newGrid.cells];
      newGrid.cells[index] = {
        cell_type: cellType,
        weight: cellType === 'weighted' ? weight : 1.0,
      };
      return { grid: newGrid };
    }),
  
  setStart: (x, y) =>
    set((state) => ({
      grid: { ...state.grid, start: [x, y] as [number, number] },
    })),
  
  setGoal: (x, y) =>
    set((state) => ({
      grid: { ...state.grid, goal: [x, y] as [number, number] },
    })),
  
  currentTool: 'wall',
  setCurrentTool: (tool) => set({ currentTool: tool }),
  
  config: {
    algorithm: 'astar',
    heuristic: 'manhattan',
    diagonal_allowed: false,
    weight_factor: 1.0,
  },
  
  setAlgorithm: (algorithm) =>
    set((state) => ({
      config: { ...state.config, algorithm },
    })),
  
  setHeuristic: (heuristic) =>
    set((state) => ({
      config: { ...state.config, heuristic },
    })),
  
  setDiagonalAllowed: (allowed) =>
    set((state) => ({
      config: { ...state.config, diagonal_allowed: allowed },
    })),
  
  setWeightFactor: (factor) =>
    set((state) => ({
      config: { ...state.config, weight_factor: factor },
    })),
  
  results: {
    rust: null,
    javascript: null,
  },
  
  setResults: (results) => set({ results }),
  
  isAnimating: false,
  animationSpeed: 1,
  currentStep: 0,
  metricsBenchmarkRunning: false,
  
  setIsAnimating: (animating) => set({ isAnimating: animating }),
  setAnimationSpeed: (speed) => set({ animationSpeed: speed }),
  setCurrentStep: (step) =>
    set((state) => ({
      currentStep: typeof step === 'function' ? (step as (prev: number) => number)(state.currentStep) : step,
    })),
  setMetricsBenchmarkRunning: (running) => set({ metricsBenchmarkRunning: running }),
  
  showComparison: true,
  setShowComparison: (show) => set({ showComparison: show }),
}));

function createEmptyGrid(
  width: number,
  height: number,
  start?: [number, number],
  goal?: [number, number]
): Grid {
  const cells = Array.from({ length: width * height }, () => ({
    cell_type: 'free' as const,
    weight: 1.0,
  }));
  
  const defaultStart: [number, number] = start ?? [Math.max(1, Math.floor(width * 0.1)), Math.floor(height / 2)];
  const defaultGoal: [number, number] =
    goal ?? [Math.max(1, width - Math.max(2, Math.floor(width * 0.1)) - 1), Math.floor(height / 2)];

  return {
    width,
    height,
    cells,
    start: clampCoordinate(defaultStart, width, height),
    goal: clampCoordinate(defaultGoal, width, height),
  };
}

function clampCoordinate([x, y]: [number, number], width: number, height: number): [number, number] {
  const cx = Math.min(width - 1, Math.max(0, Math.floor(x)));
  const cy = Math.min(height - 1, Math.max(0, Math.floor(y)));
  return [cx, cy];
}

