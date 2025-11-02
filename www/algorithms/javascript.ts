import type { Grid, RunConfig, RunResult, PathStep, HeuristicType } from '../types';

type Coord = [number, number];

interface Node {
  pos: Coord;
  key: string;
  g: number;
  h: number;
  f: number;
}

class MinHeap {
  private heap: Node[] = [];

  push(node: Node): void {
    this.heap.push(node);
    this.bubbleUp(this.heap.length - 1);
  }

  pop(): Node | undefined {
    if (this.heap.length === 0) return undefined;
    if (this.heap.length === 1) return this.heap.pop();

    const min = this.heap[0];
    this.heap[0] = this.heap.pop()!;
    this.bubbleDown(0);
    return min;
  }

  size(): number {
    return this.heap.length;
  }

  isEmpty(): boolean {
    return this.heap.length === 0;
  }

  private bubbleUp(index: number): void {
    while (index > 0) {
      const parentIndex = Math.floor((index - 1) / 2);
      if (this.heap[index].f >= this.heap[parentIndex].f) break;
      [this.heap[index], this.heap[parentIndex]] = [this.heap[parentIndex], this.heap[index]];
      index = parentIndex;
    }
  }

  private bubbleDown(index: number): void {
    while (true) {
      let smallest = index;
      const left = 2 * index + 1;
      const right = 2 * index + 2;

      if (left < this.heap.length && this.heap[left].f < this.heap[smallest].f) {
        smallest = left;
      }
      if (right < this.heap.length && this.heap[right].f < this.heap[smallest].f) {
        smallest = right;
      }
      if (smallest === index) break;

      [this.heap[index], this.heap[smallest]] = [this.heap[smallest], this.heap[index]];
      index = smallest;
    }
  }
}

function calculateHeuristic(
  pos: Coord,
  goal: Coord,
  heuristicType: HeuristicType,
  weightFactor: number
): number {
  if (weightFactor === 0) return 0;

  const dx = Math.abs(pos[0] - goal[0]);
  const dy = Math.abs(pos[1] - goal[1]);

  switch (heuristicType) {
    case 'manhattan':
      return (dx + dy) * weightFactor;
    case 'euclidean':
      return Math.sqrt(dx * dx + dy * dy) * weightFactor;
    case 'octile': {
      const d = 1.0;
      const d2 = Math.SQRT2;
      return (d * (dx + dy) + (d2 - 2 * d) * Math.min(dx, dy)) * weightFactor;
    }
    case 'weighted':
      return (dx + dy) * weightFactor * 1.5;
    default:
      return (dx + dy) * weightFactor;
  }
}

function getNeighbors(grid: Grid, pos: Coord, diagonal: boolean): Coord[] {
  const [x, y] = pos;
  const neighbors: Coord[] = [];

  const directions: Coord[] = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];

  for (const [dx, dy] of directions) {
    const nx = x + dx;
    const ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < grid.width && ny < grid.height) {
      const cell = grid.cells[ny * grid.width + nx];
      if (cell.cell_type !== 'wall') {
        neighbors.push([nx, ny]);
      }
    }
  }

  if (diagonal) {
    const diagDirections: Coord[] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];

    for (const [dx, dy] of diagDirections) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < grid.width && ny < grid.height) {
        const cell = grid.cells[ny * grid.width + nx];
        if (cell.cell_type !== 'wall') {
          neighbors.push([nx, ny]);
        }
      }
    }
  }

  return neighbors;
}

function posKey(pos: Coord): string {
  return `${pos[0]},${pos[1]}`;
}

function reconstructPath(cameFrom: Map<string, string>, currentKey: string): Coord[] {
  const path: Coord[] = [];
  let key: string | undefined = currentKey;

  while (key) {
    const [x, y] = key.split(',').map(Number) as Coord;
    path.push([x, y]);
    key = cameFrom.get(key);
  }

  path.reverse();
  return path;
}

function movementCost(from: Coord, to: Coord, weight: number): number {
  const dx = Math.abs(from[0] - to[0]);
  const dy = Math.abs(from[1] - to[1]);
  const base = dx === 1 && dy === 1 ? Math.SQRT2 : 1;
  return base * weight;
}

function runAStar(grid: Grid, config: RunConfig): RunResult {
  const startTime = performance.now();

  const openSet = new MinHeap();
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>();
  const visited: Coord[] = [];
  const steps: PathStep[] = [];
  const visitedSet = new Set<string>();

  const startKey = posKey(grid.start);
  const goalKey = posKey(grid.goal);
  const isDijkstra = config.algorithm === 'dijkstra';
  const heuristicWeight = isDijkstra ? 0 : config.weight_factor;

  const startNode: Node = {
    pos: grid.start,
    key: startKey,
    g: 0,
    h: isDijkstra ? 0 : calculateHeuristic(grid.start, grid.goal, config.heuristic, heuristicWeight),
    f: 0,
  };
  startNode.f = startNode.g + startNode.h;

  openSet.push(startNode);
  gScore.set(startKey, 0);

  let peakOpenSetSize = openSet.size();
  let expansions = 0;

  while (!openSet.isEmpty()) {
    const current = openSet.pop()!;
    const currentKey = current.key;

    const knownBest = gScore.get(currentKey) ?? Infinity;
    if (current.g > knownBest + 1e-9) {
      continue;
    }

    expansions += 1;

    if (!visitedSet.has(currentKey)) {
      visitedSet.add(currentKey);
      visited.push(current.pos);
      steps.push({
        x: current.pos[0],
        y: current.pos[1],
        g: current.g,
        h: current.h,
        f: current.f,
      });
    }

    if (currentKey === goalKey) {
      const path = reconstructPath(cameFrom, currentKey);
      const pathCost = gScore.get(goalKey) ?? current.g;
      const runtimeMs = performance.now() - startTime;

      return {
        path,
        path_length: path.length,
        path_cost: pathCost,
        visited,
        visited_count: visited.length,
        expansions,
        runtime_ms: runtimeMs,
        peak_open_set_size: peakOpenSetSize,
        steps,
        success: true,
      };
    }

    for (const neighbor of getNeighbors(grid, current.pos, config.diagonal_allowed)) {
      const neighborKey = posKey(neighbor);
      const cell = grid.cells[neighbor[1] * grid.width + neighbor[0]];
      const tentativeG = current.g + movementCost(current.pos, neighbor, cell.weight);
      const neighborBest = gScore.get(neighborKey) ?? Infinity;

      if (tentativeG + 1e-9 < neighborBest) {
        cameFrom.set(neighborKey, currentKey);
        gScore.set(neighborKey, tentativeG);

        const heuristic = isDijkstra
          ? 0
          : calculateHeuristic(neighbor, grid.goal, config.heuristic, heuristicWeight);
        const node: Node = {
          pos: neighbor,
          key: neighborKey,
          g: tentativeG,
          h: heuristic,
          f: tentativeG + heuristic,
        };

        openSet.push(node);
        peakOpenSetSize = Math.max(peakOpenSetSize, openSet.size());
      }
    }
  }

  const runtimeMs = performance.now() - startTime;

  return {
    path: [],
    path_length: 0,
    path_cost: 0,
    visited,
    visited_count: visited.length,
    expansions,
    runtime_ms: runtimeMs,
    peak_open_set_size: peakOpenSetSize,
    steps,
    success: false,
  };
}

export function runPathfindingJS(grid: Grid, config: RunConfig): RunResult {
  return runAStar(grid, config);
}

