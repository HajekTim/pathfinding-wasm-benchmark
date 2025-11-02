import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useStore } from './store';
import { GridCanvas } from './components/GridCanvas';
import { Controls } from './components/Controls';
import { BenchmarkPanel } from './components/BenchmarkPanel';
import { Toolbar } from './components/Toolbar';
import {
  initWasm,
  runPathfindingWasm,
  isWasmLoaded,
  runPathfindingWasmTyped,
  registerGridHandle,
  releaseRegisteredGridHandle,
  runPathfindingWasmTimedHandle,
  runPathfindingWasmTimed,
} from './wasm-loader';
import { runPathfindingJS } from './algorithms/javascript';
import type { BenchmarkStats, TimedBenchmarkResult, TypedGridData, RunResult, Grid } from './types';

export function App() {
  const [wasmReady, setWasmReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [benchmarkError, setBenchmarkError] = useState<string | null>(null);
  const [timedBenchmark, setTimedBenchmark] = useState<TimedBenchmarkResult | null>(null);
  const [timedBenchmarkRunning, setTimedBenchmarkRunning] = useState(false);
  const [metricsBenchmark, setMetricsBenchmark] = useState<TimedBenchmarkResult | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const grid = useStore((state) => state.grid);
  const config = useStore((state) => state.config);
  const results = useStore((state) => state.results);
  const setResults = useStore((state) => state.setResults);
  const isAnimating = useStore((state) => state.isAnimating);
  const setIsAnimating = useStore((state) => state.setIsAnimating);
  const animationSpeed = useStore((state) => state.animationSpeed);
  const currentStep = useStore((state) => state.currentStep);
  const setCurrentStep = useStore((state) => state.setCurrentStep);
  const showComparison = useStore((state) => state.showComparison);
  const metricsBenchmarkRunning = useStore((state) => state.metricsBenchmarkRunning);
  const setMetricsBenchmarkRunning = useStore((state) => state.setMetricsBenchmarkRunning);

  // Initialize WASM on mount
  useEffect(() => {
    initWasm().then((success) => {
      setWasmReady(success);
      if (!success) {
        setError('Failed to load WASM module. JavaScript-only mode enabled.');
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      releaseRegisteredGridHandle();
    };
  }, []);

  // ===== Benchmark helpers (hoisted above any references) =====
  const METRIC_BENCHMARK_RUNS = 100;

  function computeStats(samples: number[]): BenchmarkStats | null {
    if (!samples.length) return null;
    const sorted = [...samples].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
    const sum = sorted.reduce((acc, value) => acc + value, 0);
    return {
      runs: samples,
      median,
      average: sum / sorted.length,
      min: sorted[0],
      max: sorted[sorted.length - 1],
    };
  }

  function runBenchmarkSamples(
    runCount: number,
    typedGrid: TypedGridData,
    gridHandle: number | null,
    gridState: Grid,
    configState: RunConfig
  ): { result: TimedBenchmarkResult; rustError: string | null; jsError: string | null } {
    let rustStats: BenchmarkStats | null = null;
    let jsStats: BenchmarkStats | null = null;
    let rustError: string | null = null;
    let jsError: string | null = null;

    if (wasmReady && isWasmLoaded()) {
      try {
        const warmup = runPathfindingWasmTyped(typedGrid, configState);
        if (!warmup || !warmup.success) {
          throw new Error('Rust/WASM warm-up failed');
        }

        const samples: number[] = [];
        for (let i = 0; i < runCount; i++) {
          const ms = gridHandle !== null
            ? runPathfindingWasmTimedHandle(gridHandle, configState)
            : runPathfindingWasmTimed(typedGrid, configState);

          if (ms == null || !Number.isFinite(ms)) {
            throw new Error('Rust/WASM benchmark run failed');
          }
          samples.push(ms);
        }

        rustStats = computeStats(samples);
      } catch (err) {
        rustError = (err as Error).message;
        console.error('Rust benchmark error:', err);
      }
    }

    try {
      const warmup = runPathfindingJS(gridState, configState);
      if (!warmup || !warmup.success) {
        throw new Error('JavaScript warm-up failed');
      }

      const samples: number[] = [];
      for (let i = 0; i < runCount; i++) {
        const result = runPathfindingJS(gridState, configState);
        if (!result || !result.success) {
          throw new Error('JavaScript benchmark run failed');
        }
        samples.push(result.runtime_ms);
      }

      jsStats = computeStats(samples);
    } catch (err) {
      jsError = (err as Error).message;
      console.error('JS benchmark error:', err);
    }

    return {
      result: {
        runs: runCount,
        grid: { width: gridState.width, height: gridState.height },
        rust: rustStats,
        javascript: jsStats,
        timestamp: new Date().toISOString(),
      },
      rustError,
      jsError,
    };
  }

  // Animation loop
  useEffect(() => {
    if (!isAnimating) return;

    const result = showComparison ? results.rust : (results.rust || results.javascript);
    if (!result || !result.success) {
      setIsAnimating(false);
      return;
    }

    const totalSteps = result.steps.length;

    if (totalSteps === 0) {
      setCurrentStep(totalSteps);
      setIsAnimating(false);
      return;
    }

    const delay = 1000 / (30 * animationSpeed); // 30 fps base
    let cancelled = false;

    const runFrame = () => {
      if (cancelled) return;

      const { currentStep: prevStep } = useStore.getState();
      const nextStep = prevStep + 1;

      if (nextStep >= totalSteps) {
        setCurrentStep(totalSteps);
        setIsAnimating(false);
        cancelled = true;
        return;
      }

      setCurrentStep(nextStep);

      animationFrameRef.current = window.setTimeout(runFrame, delay);
    };

    // Kick off animation cycle
    animationFrameRef.current = window.setTimeout(runFrame, delay);

    return () => {
      cancelled = true;
      if (animationFrameRef.current !== null) {
        clearTimeout(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };
  }, [isAnimating, animationSpeed, results, showComparison, setIsAnimating, setCurrentStep]);

  const handleRun = useCallback(async () => {
    // Stop any ongoing animation first
    if (animationFrameRef.current !== null) {
      clearTimeout(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setIsAnimating(false);
    setError(null);
    setCurrentStep(0);
    
    let rustResult: RunResult | null = null;
    let jsResult: RunResult | null = null;

    if (showComparison) {
      // Run both implementations
      if (wasmReady && isWasmLoaded()) {
        try {
          rustResult = runPathfindingWasm(grid, config);
          if (!rustResult) {
            setError('Failed to run Rust/WASM algorithm');
          }
        } catch (err) {
          console.error('WASM error:', err);
          setError('Rust/WASM error: ' + (err as Error).message);
        }
      }
      
      try {
        jsResult = runPathfindingJS(grid, config);
      } catch (err) {
        console.error('JavaScript error:', err);
        setError('JavaScript error: ' + (err as Error).message);
      }
    } else {
      // Run only Rust if available, otherwise JS
      if (wasmReady && isWasmLoaded()) {
        try {
          rustResult = runPathfindingWasm(grid, config);
          if (!rustResult) {
            setError('Failed to run Rust/WASM algorithm, falling back to JavaScript');
            jsResult = runPathfindingJS(grid, config);
          }
        } catch (err) {
          console.error('WASM error, falling back to JS:', err);
          setError('Rust/WASM error, using JavaScript fallback');
          jsResult = runPathfindingJS(grid, config);
        }
      } else {
        try {
          jsResult = runPathfindingJS(grid, config);
        } catch (err) {
          console.error('JavaScript error:', err);
          setError('JavaScript error: ' + (err as Error).message);
        }
      }
    }

    setResults({ rust: rustResult, javascript: jsResult });
    
    // Start animation if path found
    if (rustResult?.success || jsResult?.success) {
      setIsAnimating(true);
      const { handle: gridHandle, data: typedGrid } = registerGridHandle(grid);
      setMetricsBenchmarkRunning(true);
      try {
        const { result: metricsResult, rustError, jsError } = runBenchmarkSamples(
          METRIC_BENCHMARK_RUNS,
          typedGrid,
          gridHandle,
          grid,
          config
        );
        setMetricsBenchmark(metricsResult);

        if (rustError || jsError) {
          const messages = [rustError, jsError].filter(Boolean).join(' | ');
          if (messages) {
            setBenchmarkError(messages);
          }
        } else {
          setBenchmarkError(null);
        }
      } finally {
        setMetricsBenchmarkRunning(false);
      }
    } else {
      // No path found
      if (!rustResult && !jsResult) {
        setError('Algorithm failed to run');
      } else {
        setError('No path found! Try a different maze or check that start and goal are not blocked.');
      }
      setMetricsBenchmark(null);
    }
  }, [
    grid,
    config,
    wasmReady,
    showComparison,
    setResults,
    setIsAnimating,
    setCurrentStep,
    runBenchmarkSamples,
    setMetricsBenchmarkRunning,
    setMetricsBenchmark,
    setBenchmarkError,
  ]);

  const handleReset = useCallback(() => {
    if (animationFrameRef.current !== null) {
      clearTimeout(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setResults({ rust: null, javascript: null });
    setCurrentStep(0);
    setIsAnimating(false);
    setError(null);
    setMetricsBenchmark(null);
  }, [setResults, setCurrentStep, setIsAnimating, setMetricsBenchmark]);

  const handleStep = useCallback(() => {
    const result = showComparison ? results.rust : (results.rust || results.javascript);
    if (!result || !result.success) return;
    
    setCurrentStep((prev) => Math.min(prev + 1, result.steps.length));
  }, [results, showComparison, setCurrentStep]);

  const handleExportJSON = useCallback(() => {
    const exportData = {
      grid,
      config,
      results: {
        rust: results.rust,
        javascript: results.javascript,
      },
      timestamp: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pathfinding-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [grid, config, results]);

  const handleExportPNG = useCallback(() => {
    const canvas = document.querySelector('canvas');
    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `pathfinding-${Date.now()}.png`;
      link.click();
      URL.revokeObjectURL(url);
    });
  }, []);

  

  const handleTimedBenchmark = useCallback(
    async (runCount: number) => {
      if (runCount <= 0) {
        return;
      }

      if (animationFrameRef.current !== null) {
        clearTimeout(animationFrameRef.current);
        animationFrameRef.current = null;
      }

      setIsAnimating(false);
      setCurrentStep(0);
      setTimedBenchmarkRunning(true);
      setBenchmarkError(null);
      setError(null);

      try {
        const { handle: gridHandle, data: typedGrid } = registerGridHandle(grid);
        const { result, rustError, jsError } = runBenchmarkSamples(runCount, typedGrid, gridHandle, grid, config);

        setTimedBenchmark(result);

        if (rustError || jsError) {
          const messages = [rustError, jsError].filter(Boolean).join(' | ');
          setBenchmarkError(messages || null);
        } else {
          setBenchmarkError(null);
        }
      } finally {
        setTimedBenchmarkRunning(false);
      }
    },
    [grid, config, setCurrentStep, setIsAnimating, runBenchmarkSamples]
  );

  const displayResult = showComparison ? results.rust : (results.rust || results.javascript);

  return (
    <div style={styles.app}>
      <header style={styles.header}>
        <h1 style={styles.title}>🚀 Pathfinding Visualizer</h1>
        <p style={styles.subtitle}>
          A* & Dijkstra Algorithms - Rust/WASM vs JavaScript
        </p>
        {!wasmReady && (
          <div style={styles.warning}>
            ⚠️ Running in JavaScript-only mode
          </div>
        )}
        {(error || benchmarkError) && (
          <div style={styles.error}>
            ❌ {error ?? benchmarkError}
          </div>
        )}
      </header>

      <div style={styles.content}>
        <aside style={styles.sidebar}>
          <Toolbar 
            onExportJSON={handleExportJSON}
            onExportPNG={handleExportPNG}
          />
        </aside>

        <main style={styles.main}>
          <div style={styles.canvasContainer}>
            <GridCanvas result={displayResult} />
          </div>
          
          <BenchmarkPanel
            rustResult={results.rust}
            jsResult={results.javascript}
            showComparison={showComparison}
            timedBenchmark={timedBenchmark}
            timedBenchmarkRunning={timedBenchmarkRunning}
            metricsBenchmark={metricsBenchmark}
            metricsBenchmarkRunning={metricsBenchmarkRunning}
          />
        </main>

        <aside style={styles.sidebar}>
          <Controls
            onRun={handleRun}
            onReset={handleReset}
            onStep={handleStep}
            onTimedBenchmark={handleTimedBenchmark}
            timedBenchmarkRunning={timedBenchmarkRunning}
          />
        </aside>
      </div>

      <footer style={styles.footer}>
        <p>
          Grid: {grid.width}×{grid.height} | 
          Start: ({grid.start[0]}, {grid.start[1]}) | 
          Goal: ({grid.goal[0]}, {grid.goal[1]})
        </p>
      </footer>
    </div>
  );
}

const styles = {
  app: {
    minHeight: '100vh',
    backgroundColor: '#34495e',
    display: 'flex',
    flexDirection: 'column',
  } as React.CSSProperties,
  header: {
    backgroundColor: '#2c3e50',
    padding: '20px',
    textAlign: 'center',
    color: 'white',
    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
  } as React.CSSProperties,
  title: {
    margin: '0 0 8px 0',
    fontSize: '32px',
    fontWeight: 'bold',
  } as React.CSSProperties,
  subtitle: {
    margin: '0',
    fontSize: '16px',
    color: '#bdc3c7',
  } as React.CSSProperties,
  warning: {
    marginTop: '12px',
    padding: '8px 16px',
    backgroundColor: '#f39c12',
    color: 'white',
    borderRadius: '4px',
    display: 'inline-block',
  } as React.CSSProperties,
  error: {
    marginTop: '12px',
    padding: '8px 16px',
    backgroundColor: '#e74c3c',
    color: 'white',
    borderRadius: '4px',
    display: 'inline-block',
  } as React.CSSProperties,
  content: {
    flex: 1,
    display: 'flex',
    gap: '20px',
    padding: '20px',
    maxWidth: '1800px',
    margin: '0 auto',
    width: '100%',
  } as React.CSSProperties,
  sidebar: {
    flexShrink: 0,
  } as React.CSSProperties,
  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  } as React.CSSProperties,
  canvasContainer: {
    backgroundColor: '#ecf0f1',
    padding: '20px',
    borderRadius: '8px',
    display: 'flex',
    justifyContent: 'center',
  } as React.CSSProperties,
  footer: {
    backgroundColor: '#2c3e50',
    padding: '12px 20px',
    textAlign: 'center',
    color: '#bdc3c7',
    fontSize: '14px',
  } as React.CSSProperties,
};

