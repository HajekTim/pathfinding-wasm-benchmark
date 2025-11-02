import type { Grid, RunConfig, RunResult, TypedGridData } from './types';

let wasmModule: any = null;
let registeredGridHandle: number | null = null;

export async function initWasm() {
  try {
    // @ts-ignore - dynamically imported WASM module
    const module = await import('./pkg/rust_pathfinder.js');
    await module.default();
    wasmModule = module;
    console.log('WASM module loaded successfully');
    return true;
  } catch (error) {
    console.error('Failed to load WASM module:', error);
    return false;
  }
}

export function prepareTypedGrid(grid: Grid): TypedGridData {
  const total = grid.width * grid.height;
  const cellTypes = new Uint8Array(total);
  const weights = new Float64Array(total);

  for (let i = 0; i < total; i++) {
    const cell = grid.cells[i];
    switch (cell.cell_type) {
      case 'wall':
        cellTypes[i] = 1;
        weights[i] = 1.0;
        break;
      case 'weighted':
        cellTypes[i] = 2;
        weights[i] = cell.weight;
        break;
      default:
        cellTypes[i] = 0;
        weights[i] = 1.0;
        break;
    }
  }

  return {
    cellTypes,
    weights,
    width: grid.width,
    height: grid.height,
    start: grid.start,
    goal: grid.goal,
  };
}

export function runPathfindingWasmTyped(
  data: TypedGridData,
  config: RunConfig
): RunResult | null {
  if (!wasmModule || typeof wasmModule.run_pathfinding_typed !== 'function') {
    console.error('WASM module not initialized');
    return null;
  }

  try {
    const result = wasmModule.run_pathfinding_typed(
      data.cellTypes,
      data.weights,
      data.width,
      data.height,
      data.start[0],
      data.start[1],
      data.goal[0],
      data.goal[1],
      config
    );

    return result as RunResult;
  } catch (error) {
    console.error('Error running WASM pathfinding (typed):', error);
    return null;
  }
}

export function runPathfindingWasm(grid: Grid, config: RunConfig): RunResult | null {
  const data = prepareTypedGrid(grid);
  return runPathfindingWasmTyped(data, config);
}

export function registerGridHandle(grid: Grid): { handle: number | null; data: TypedGridData } {
  const data = prepareTypedGrid(grid);

  if (!wasmModule || typeof wasmModule.init_grid_handle !== 'function') {
    return { handle: null, data };
  }

  if (registeredGridHandle !== null && typeof wasmModule.drop_grid_handle === 'function') {
    try {
      wasmModule.drop_grid_handle(registeredGridHandle);
    } catch (error) {
      console.warn('Failed to drop previous grid handle:', error);
    }
    registeredGridHandle = null;
  }

  try {
    const handle = wasmModule.init_grid_handle(
      data.cellTypes,
      data.weights,
      data.width,
      data.height,
      data.start[0],
      data.start[1],
      data.goal[0],
      data.goal[1]
    );

    if (typeof handle === 'number' && handle >= 0) {
      registeredGridHandle = handle;
      return { handle, data };
    }
  } catch (error) {
    console.error('Failed to register grid handle:', error);
  }

  return { handle: null, data };
}

export function releaseRegisteredGridHandle(): void {
  if (registeredGridHandle !== null && wasmModule && typeof wasmModule.drop_grid_handle === 'function') {
    try {
      wasmModule.drop_grid_handle(registeredGridHandle);
    } catch (error) {
      console.warn('Failed to release grid handle:', error);
    }
  }
  registeredGridHandle = null;
}

export function runPathfindingWasmTimedHandle(handle: number, config: RunConfig): number | null {
  if (!wasmModule || typeof wasmModule.run_pathfinding_timed_handle !== 'function') {
    return null;
  }

  try {
    const ms = wasmModule.run_pathfinding_timed_handle(handle, config);
    return typeof ms === 'number' ? ms : null;
  } catch (error) {
    console.error('Error running WASM timed (handle):', error);
    return null;
  }
}

export function runPathfindingWasmTimed(data: TypedGridData, config: RunConfig): number | null {
  if (!wasmModule || typeof wasmModule.run_pathfinding_typed_runtime !== 'function') {
    return null;
  }

  try {
    const ms = wasmModule.run_pathfinding_typed_runtime(
      data.cellTypes,
      data.weights,
      data.width,
      data.height,
      data.start[0],
      data.start[1],
      data.goal[0],
      data.goal[1],
      config
    );
    return typeof ms === 'number' ? ms : null;
  } catch (error) {
    console.error('Error running WASM timed (typed):', error);
    return null;
  }
}

export function isWasmLoaded(): boolean {
  return wasmModule !== null;
}

