import type { Grid, PresetType } from './types';

export function applyPreset(grid: Grid, preset: PresetType): Grid {
  const newGrid: Grid = {
    ...grid,
    cells: Array.from({ length: grid.width * grid.height }, () => ({
      cell_type: 'free' as const,
      weight: 1.0,
    })),
  };

  const ensureOdd = (value: number, max: number) => {
    let v = Math.max(1, Math.min(max - 2, value));
    if (v % 2 === 0) {
      v = v === max - 2 ? v - 1 : v + 1;
    }
    return Math.max(1, Math.min(max - 2, v));
  };

  switch (preset) {
    case 'maze': {
      const startX = ensureOdd(1, newGrid.width);
      const startY = ensureOdd(Math.floor(newGrid.height / 2), newGrid.height);
      const goalX = ensureOdd(newGrid.width - 2, newGrid.width);
      const goalY = ensureOdd(Math.floor(newGrid.height / 2), newGrid.height);

      newGrid.start = [startX, startY];
      newGrid.goal = [goalX, goalY];

      generateMaze(newGrid, newGrid.start, newGrid.goal);
      break;
    }
    case 'open': {
      ensureStartGoalClear(newGrid);
      break;
    }
    case 'obstacles': {
      generateRandomObstacles(newGrid);
      ensureStartGoalClear(newGrid);
      break;
    }
    case 'weighted': {
      generateWeightedTerrain(newGrid);
      ensureStartGoalClear(newGrid);
      break;
    }
    case 'corridor': {
      generateNarrowCorridor(newGrid);
      ensureStartGoalClear(newGrid);
      break;
    }
  }

  return newGrid;
}

function ensureStartGoalClear(grid: Grid): void {
  const { width, height } = grid;

  const clearArea = (cx: number, cy: number) => {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const index = ny * width + nx;
          grid.cells[index] = { cell_type: 'free', weight: 1.0 };
        }
      }
    }
  };

  clearArea(grid.start[0], grid.start[1]);
  clearArea(grid.goal[0], grid.goal[1]);
}

function generateMaze(grid: Grid, start: [number, number], goal: [number, number]): void {
  const { width, height } = grid;

  // Fill entire grid with walls
  for (let i = 0; i < grid.cells.length; i++) {
    grid.cells[i] = { cell_type: 'wall', weight: 1.0 };
  }

  const carve = (x: number, y: number) => {
    const index = y * width + x;
    grid.cells[index] = { cell_type: 'free', weight: 1.0 };
  };

  const neighbors = (x: number, y: number) => {
    const dirs: Array<[number, number]> = [
      [0, -2],
      [2, 0],
      [0, 2],
      [-2, 0],
    ];

    return dirs
      .map(([dx, dy]) => [x + dx, y + dy] as [number, number])
      .filter(([nx, ny]) => nx > 0 && nx < width && ny > 0 && ny < height);
  };

  const startX = start[0];
  const startY = start[1];
  const stack: Array<[number, number]> = [[startX, startY]];
  const visited = new Set<string>([`${startX},${startY}`]);

  carve(startX, startY);

  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];
    const unvisitedNeighbors = neighbors(cx, cy).filter(([nx, ny]) => !visited.has(`${nx},${ny}`));

    if (unvisitedNeighbors.length === 0) {
      stack.pop();
      continue;
    }

    const [nx, ny] = unvisitedNeighbors[Math.floor(Math.random() * unvisitedNeighbors.length)];
    const betweenX = cx + (nx - cx) / 2;
    const betweenY = cy + (ny - cy) / 2;

    carve(betweenX, betweenY);
    carve(nx, ny);

    visited.add(`${nx},${ny}`);
    stack.push([nx, ny]);
  }

  // Ensure start and goal have openings to the maze edges
  carve(startX - 1 >= 0 ? startX - 1 : startX + 1, startY);
  carve(goal[0] + 1 < width ? goal[0] + 1 : goal[0] - 1, goal[1]);

  ensureStartGoalClear(grid);
}

function generateRandomObstacles(grid: Grid): void {
  const { width, height } = grid;
  const obstacleCount = Math.floor(width * height * 0.2); // 20% obstacles
  
  for (let i = 0; i < obstacleCount; i++) {
    const x = Math.floor(Math.random() * width);
    const y = Math.floor(Math.random() * height);
    const index = y * width + x;
    
    // Avoid start and goal
    if ((x !== grid.start[0] || y !== grid.start[1]) &&
        (x !== grid.goal[0] || y !== grid.goal[1])) {
      grid.cells[index] = { cell_type: 'wall', weight: 1.0 };
    }
  }
}

function generateWeightedTerrain(grid: Grid): void {
  const { width, height } = grid;
  
  // Create some weighted regions using Perlin-like noise
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = y * width + x;
      
      // Simple noise function
      const noise = (Math.sin(x * 0.1) + Math.cos(y * 0.1) + 
                     Math.sin((x + y) * 0.05)) / 3;
      
      if (noise > 0.3) {
        const weight = 2.0 + noise * 3.0; // Weight between 2 and 5
        grid.cells[index] = { cell_type: 'weighted', weight };
      }
    }
  }
}

function generateNarrowCorridor(grid: Grid): void {
  const { width, height } = grid;
  
  // Fill with walls
  for (let i = 0; i < grid.cells.length; i++) {
    grid.cells[i] = { cell_type: 'wall', weight: 1.0 };
  }
  
  // Create a winding corridor
  let x = grid.start[0];
  let y = grid.start[1];
  const corridorWidth = 2;
  
  const clearCorridor = (cx: number, cy: number) => {
    for (let dy = -corridorWidth; dy <= corridorWidth; dy++) {
      for (let dx = -corridorWidth; dx <= corridorWidth; dx++) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const index = ny * width + nx;
          grid.cells[index] = { cell_type: 'free', weight: 1.0 };
        }
      }
    }
  };
  
  clearCorridor(x, y);
  
  while (x < grid.goal[0] - 5 || Math.abs(y - grid.goal[1]) > 5) {
    const direction = Math.random();
    
    if (x < grid.goal[0] - 5 && direction < 0.6) {
      x += 1;
    } else if (y < grid.goal[1] && direction < 0.8) {
      y += 1;
    } else if (y > grid.goal[1]) {
      y -= 1;
    }
    
    clearCorridor(x, y);
  }
  
  // Clear path to goal
  while (x !== grid.goal[0] || y !== grid.goal[1]) {
    if (x < grid.goal[0]) x++;
    else if (x > grid.goal[0]) x--;
    if (y < grid.goal[1]) y++;
    else if (y > grid.goal[1]) y--;
    clearCorridor(x, y);
  }
}

