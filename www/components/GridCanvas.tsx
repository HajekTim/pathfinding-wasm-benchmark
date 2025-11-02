import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { useStore } from '../store';
import type { Grid, RunResult } from '../types';

const CANVAS_MAX_WIDTH = 960;
const CANVAS_MAX_HEIGHT = 540;
const MIN_CELL_SIZE = 2;
const COLORS = {
  free: '#ffffff',
  wall: '#2c3e50',
  weighted: '#f39c12',
  start: '#27ae60',
  goal: '#e74c3c',
  visited: '#3498db',
  path: '#9b59b6',
  openSet: '#1abc9c',
};

interface GridCanvasProps {
  result?: RunResult | null;
}

export function GridCanvas({ result }: GridCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartTool, setDragStartTool] = useState<string | null>(null);
  
  const grid = useStore((state) => state.grid);
  const currentTool = useStore((state) => state.currentTool);
  const updateCell = useStore((state) => state.updateCell);
  const setStart = useStore((state) => state.setStart);
  const setGoal = useStore((state) => state.setGoal);
  const currentStep = useStore((state) => state.currentStep);

  const cellSize = useMemo(() => {
    const widthConstraint = Math.max(MIN_CELL_SIZE, Math.floor(CANVAS_MAX_WIDTH / grid.width));
    const heightConstraint = Math.max(MIN_CELL_SIZE, Math.floor(CANVAS_MAX_HEIGHT / grid.height));
    return Math.max(MIN_CELL_SIZE, Math.min(widthConstraint, heightConstraint));
  }, [grid.width, grid.height]);

  const canvasWidth = useMemo(() => grid.width * cellSize, [grid.width, cellSize]);
  const canvasHeight = useMemo(() => grid.height * cellSize, [grid.height, cellSize]);
  const displaySize = useMemo(() => {
    if (canvasWidth === 0 || canvasHeight === 0) {
      return { width: 0, height: 0, scale: 1 };
    }
    const scale = Math.min(1, CANVAS_MAX_WIDTH / canvasWidth, CANVAS_MAX_HEIGHT / canvasHeight);
    return {
      width: canvasWidth * scale,
      height: canvasHeight * scale,
      scale,
    };
  }, [canvasWidth, canvasHeight]);

  const drawGrid = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;

    // Draw cells
    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const cell = grid.cells[y * grid.width + x];
        let color = COLORS.free;

        if (cell.cell_type === 'wall') {
          color = COLORS.wall;
        } else if (cell.cell_type === 'weighted') {
          // Gradient based on weight
          const intensity = Math.min(cell.weight / 5, 1);
          const r = 243;
          const g = Math.floor(156 * (1 - intensity * 0.5));
          const b = 18;
          color = `rgb(${r}, ${g}, ${b})`;
        }

        ctx.fillStyle = color;
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }
    }

    // Draw visited cells and path if result exists
    if (result && result.success) {
      // Draw visited cells up to current step
      const stepsToShow = result.steps.slice(0, currentStep);
      
      for (const step of stepsToShow) {
        ctx.fillStyle = COLORS.visited;
        ctx.globalAlpha = 0.4;
        ctx.fillRect(step.x * cellSize, step.y * cellSize, cellSize, cellSize);
      }
      
      ctx.globalAlpha = 1.0;

      // Draw path if animation is complete
      if (currentStep >= result.steps.length) {
        for (const [x, y] of result.path) {
          ctx.fillStyle = COLORS.path;
          ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
        }
      }
    }

    // Draw start and goal
    ctx.fillStyle = COLORS.start;
    ctx.fillRect(
      grid.start[0] * cellSize,
      grid.start[1] * cellSize,
      cellSize,
      cellSize
    );

    ctx.fillStyle = COLORS.goal;
    ctx.fillRect(
      grid.goal[0] * cellSize,
      grid.goal[1] * cellSize,
      cellSize,
      cellSize
    );

    // Draw grid lines (subtle)
    if (cellSize >= 10) {
      ctx.strokeStyle = '#ecf0f1';
      ctx.lineWidth = 0.5;
      for (let x = 0; x <= grid.width; x++) {
        ctx.beginPath();
        ctx.moveTo(x * cellSize, 0);
        ctx.lineTo(x * cellSize, grid.height * cellSize);
        ctx.stroke();
      }
      for (let y = 0; y <= grid.height; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * cellSize);
        ctx.lineTo(grid.width * cellSize, y * cellSize);
        ctx.stroke();
      }
    }
  }, [grid, result, currentStep, cellSize, canvasWidth, canvasHeight]);

  useEffect(() => {
    drawGrid();
  }, [drawGrid]);

  const getCellFromMouse = (e: React.MouseEvent<HTMLCanvasElement>): [number, number] | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / cellSize);
    const y = Math.floor((e.clientY - rect.top) / cellSize);

    if (x >= 0 && x < grid.width && y >= 0 && y < grid.height) {
      return [x, y];
    }
    return null;
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const cell = getCellFromMouse(e);
    if (!cell) return;

    setIsDragging(true);
    setDragStartTool(currentTool);
    handleCellClick(cell[0], cell[1]);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging || !dragStartTool) return;

    const cell = getCellFromMouse(e);
    if (!cell) return;

    handleCellClick(cell[0], cell[1]);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    setDragStartTool(null);
  };

  const handleCellClick = (x: number, y: number) => {
    const tool = isDragging ? dragStartTool : currentTool;
    
    if (tool === 'start') {
      setStart(x, y);
    } else if (tool === 'goal') {
      setGoal(x, y);
    } else if (tool === 'wall') {
      if (!(x === grid.start[0] && y === grid.start[1]) &&
          !(x === grid.goal[0] && y === grid.goal[1])) {
        updateCell(x, y, 'wall');
      }
    } else if (tool === 'weight') {
      if (!(x === grid.start[0] && y === grid.start[1]) &&
          !(x === grid.goal[0] && y === grid.goal[1])) {
        updateCell(x, y, 'weighted', 2.5);
      }
    } else if (tool === 'erase') {
      if (!(x === grid.start[0] && y === grid.start[1]) &&
          !(x === grid.goal[0] && y === grid.goal[1])) {
        updateCell(x, y, 'free');
      }
    }
  };

  return (
    <div
      style={{
        overflow: 'auto',
        maxHeight: '80vh',
        border: '2px solid #34495e',
        borderRadius: '4px',
        backgroundColor: '#2c3e50',
        margin: '0 auto',
        width: `${displaySize.width}px`,
      }}
    >
      <canvas
        ref={canvasRef}
        width={canvasWidth}
        height={canvasHeight}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{
          cursor: 'crosshair',
          display: 'block',
          width: `${displaySize.width}px`,
          height: `${displaySize.height}px`,
        }}
      />
    </div>
  );
}

