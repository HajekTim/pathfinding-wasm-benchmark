import React, { useState, useEffect } from 'react';
import { useStore } from '../store';
import type { AlgorithmType, HeuristicType, PresetType } from '../types';
import { applyPreset } from '../presets';

interface ControlsProps {
  onRun: () => void;
  onReset: () => void;
  onStep: () => void;
  onTimedBenchmark: (runs: number) => void;
  timedBenchmarkRunning: boolean;
}

export function Controls({ onRun, onReset, onStep, onTimedBenchmark, timedBenchmarkRunning }: ControlsProps) {
  const config = useStore((state) => state.config);
  const setAlgorithm = useStore((state) => state.setAlgorithm);
  const setHeuristic = useStore((state) => state.setHeuristic);
  const setDiagonalAllowed = useStore((state) => state.setDiagonalAllowed);
  const setWeightFactor = useStore((state) => state.setWeightFactor);
  const isAnimating = useStore((state) => state.isAnimating);
  const setIsAnimating = useStore((state) => state.setIsAnimating);
  const animationSpeed = useStore((state) => state.animationSpeed);
  const setAnimationSpeed = useStore((state) => state.setAnimationSpeed);
  const showComparison = useStore((state) => state.showComparison);
  const setShowComparison = useStore((state) => state.setShowComparison);
  const grid = useStore((state) => state.grid);
  const setGrid = useStore((state) => state.setGrid);
  const resizeGrid = useStore((state) => state.resizeGrid);

  const metricsBenchmarkRunning = useStore((state) => state.metricsBenchmarkRunning);

  const [selectedGridSize, setSelectedGridSize] = useState(`${grid.width}x${grid.height}`);
  const [benchmarkRuns, setBenchmarkRuns] = useState(10);

  const handlePresetChange = (preset: PresetType) => {
    const newGrid = applyPreset(grid, preset);
    setGrid(newGrid);
    onReset();
  };

  const gridSizeOptions = [
    { label: '100 × 60 (Standard)', value: '100x60', width: 100, height: 60 },
    { label: '160 × 100 (Performance)', value: '160x100', width: 160, height: 100 },
    { label: '200 × 120 (Stress Test)', value: '200x120', width: 200, height: 120 },
    { label: '2000 × 1200 (Extreme)', value: '2000x1200', width: 2000, height: 1200 },
  ];

  const handleGridSizeChange = (value: string) => {
    setSelectedGridSize(value);
    const option = gridSizeOptions.find((opt) => opt.value === value);
    if (option) {
      resizeGrid(option.width, option.height);
      onReset();
    }
  };

  const handleTimedBenchmarkClick = () => {
    if (benchmarkRuns > 0) {
      onTimedBenchmark(benchmarkRuns);
    }
  };

  useEffect(() => {
    setSelectedGridSize(`${grid.width}x${grid.height}`);
  }, [grid.width, grid.height]);

  return (
    <div style={styles.container}>
      <div style={styles.section}>
        <h3 style={styles.heading}>Algorithm Controls</h3>
        
        <div style={styles.row}>
          <button 
            onClick={onRun} 
            disabled={isAnimating || metricsBenchmarkRunning || timedBenchmarkRunning}
            style={{ ...styles.button, ...styles.primaryButton }}
          >
            {isAnimating ? 'Running...' : 'Run'}
          </button>
          
          <button 
            onClick={onStep}
            disabled={isAnimating}
            style={styles.button}
          >
            Step
          </button>
          
          <button 
            onClick={() => setIsAnimating(!isAnimating)}
            style={styles.button}
          >
            {isAnimating ? 'Pause' : 'Play'}
          </button>
          
          <button 
            onClick={onReset}
            style={{ ...styles.button, ...styles.dangerButton }}
          >
            Reset
          </button>
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Speed: {animationSpeed}x</label>
          <input
            type="range"
            min="0.25"
            max="4"
            step="0.25"
            value={animationSpeed}
            onChange={(e) => setAnimationSpeed(parseFloat(e.target.value))}
            style={styles.slider}
          />
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.heading}>Algorithm</h3>
        
        <div style={styles.formGroup}>
          <label style={styles.label}>Type:</label>
          <select
            value={config.algorithm}
            onChange={(e) => setAlgorithm(e.target.value as AlgorithmType)}
            style={styles.select}
          >
            <option value="astar">A*</option>
            <option value="dijkstra">Dijkstra</option>
          </select>
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Heuristic:</label>
          <select
            value={config.heuristic}
            onChange={(e) => setHeuristic(e.target.value as HeuristicType)}
            disabled={config.algorithm === 'dijkstra'}
            style={styles.select}
          >
            <option value="manhattan">Manhattan</option>
            <option value="euclidean">Euclidean</option>
            <option value="octile">Octile</option>
            <option value="weighted">Weighted</option>
          </select>
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Weight Factor:</label>
          <input
            type="number"
            min="0.1"
            max="5"
            step="0.1"
            value={config.weight_factor}
            onChange={(e) => setWeightFactor(parseFloat(e.target.value))}
            disabled={config.algorithm === 'dijkstra'}
            style={styles.input}
          />
        </div>

        <div style={styles.formGroup}>
          <label style={styles.checkboxLabel}>
            <input
              type="checkbox"
              checked={config.diagonal_allowed}
              onChange={(e) => setDiagonalAllowed(e.target.checked)}
              style={styles.checkbox}
            />
            Allow Diagonal Movement
          </label>
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.heading}>Presets</h3>
        
        <div style={styles.buttonGrid}>
          <button onClick={() => handlePresetChange('open')} style={styles.presetButton}>
            Open Field
          </button>
          <button onClick={() => handlePresetChange('maze')} style={styles.presetButton}>
            Maze
          </button>
          <button onClick={() => handlePresetChange('obstacles')} style={styles.presetButton}>
            Obstacles
          </button>
          <button onClick={() => handlePresetChange('weighted')} style={styles.presetButton}>
            Weighted Terrain
          </button>
          <button onClick={() => handlePresetChange('corridor')} style={styles.presetButton}>
            Narrow Corridor
          </button>
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.heading}>Grid Size</h3>
        <div style={styles.formGroup}>
          <label style={styles.label}>Preset sizes:</label>
          <select
            value={selectedGridSize}
            onChange={(e) => handleGridSizeChange(e.target.value)}
            style={styles.select}
          >
            {gridSizeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.heading}>Benchmark</h3>
        <div style={styles.formGroup}>
          <label style={styles.label}>Timed runs (warm-up + median):</label>
          <input
            type="number"
            min={3}
            max={50}
            step={1}
            value={benchmarkRuns}
            onChange={(e) => setBenchmarkRuns(Math.max(1, parseInt(e.target.value, 10) || 1))}
            style={styles.input}
          />
        </div>
        <button
          onClick={handleTimedBenchmarkClick}
          disabled={timedBenchmarkRunning || metricsBenchmarkRunning || isAnimating}
          style={{
            ...styles.button,
            ...styles.primaryButton,
            opacity: timedBenchmarkRunning || metricsBenchmarkRunning || isAnimating ? 0.6 : 1,
            cursor:
              timedBenchmarkRunning || metricsBenchmarkRunning || isAnimating
                ? 'not-allowed'
                : 'pointer',
          }}
        >
          {timedBenchmarkRunning ? 'Benchmarking…' : 'Timed Benchmark'}
        </button>
      </div>

      <div style={styles.section}>
        <label style={styles.checkboxLabel}>
          <input
            type="checkbox"
            checked={showComparison}
            onChange={(e) => setShowComparison(e.target.checked)}
            style={styles.checkbox}
          />
          Show Rust vs JavaScript Comparison
        </label>
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: '20px',
    backgroundColor: '#ecf0f1',
    borderRadius: '8px',
    maxWidth: '400px',
  } as React.CSSProperties,
  section: {
    marginBottom: '24px',
    paddingBottom: '16px',
    borderBottom: '1px solid #bdc3c7',
  } as React.CSSProperties,
  heading: {
    margin: '0 0 12px 0',
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#2c3e50',
  } as React.CSSProperties,
  row: {
    display: 'flex',
    gap: '8px',
    marginBottom: '12px',
  } as React.CSSProperties,
  button: {
    padding: '8px 16px',
    fontSize: '14px',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    backgroundColor: '#95a5a6',
    color: 'white',
    transition: 'background-color 0.2s',
  } as React.CSSProperties,
  primaryButton: {
    backgroundColor: '#3498db',
  } as React.CSSProperties,
  dangerButton: {
    backgroundColor: '#e74c3c',
  } as React.CSSProperties,
  formGroup: {
    marginBottom: '12px',
  } as React.CSSProperties,
  label: {
    display: 'block',
    marginBottom: '4px',
    fontSize: '14px',
    fontWeight: '500',
    color: '#34495e',
  } as React.CSSProperties,
  select: {
    width: '100%',
    padding: '8px',
    fontSize: '14px',
    borderRadius: '4px',
    border: '1px solid #bdc3c7',
  } as React.CSSProperties,
  input: {
    width: '100%',
    padding: '8px',
    fontSize: '14px',
    borderRadius: '4px',
    border: '1px solid #bdc3c7',
  } as React.CSSProperties,
  slider: {
    width: '100%',
  } as React.CSSProperties,
  checkboxLabel: {
    display: 'flex',
    alignItems: 'center',
    fontSize: '14px',
    color: '#34495e',
    cursor: 'pointer',
  } as React.CSSProperties,
  checkbox: {
    marginRight: '8px',
    cursor: 'pointer',
  } as React.CSSProperties,
  buttonGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: '8px',
  } as React.CSSProperties,
  presetButton: {
    padding: '8px 12px',
    fontSize: '13px',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    backgroundColor: '#34495e',
    color: 'white',
    transition: 'background-color 0.2s',
  } as React.CSSProperties,
};

