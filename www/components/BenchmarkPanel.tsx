import React from 'react';
import type { RunResult, TimedBenchmarkResult, BenchmarkStats } from '../types';

interface BenchmarkPanelProps {
  rustResult: RunResult | null;
  jsResult: RunResult | null;
  showComparison: boolean;
  timedBenchmark?: TimedBenchmarkResult | null;
  timedBenchmarkRunning?: boolean;
  metricsBenchmark?: TimedBenchmarkResult | null;
  metricsBenchmarkRunning?: boolean;
}

export function BenchmarkPanel({
  rustResult,
  jsResult,
  showComparison,
  timedBenchmark,
  timedBenchmarkRunning,
  metricsBenchmark,
  metricsBenchmarkRunning,
}: BenchmarkPanelProps) {
  const aggregateRunCount = metricsBenchmark?.runs ?? 100;
  const formatNumber = (num: number, decimals: number = 2): string => {
    return num.toFixed(decimals);
  };

  const calculateSpeedup = (): string => {
    const rustRuntime = metricsBenchmark?.rust?.median ?? rustResult?.runtime_ms;
    const jsRuntime = metricsBenchmark?.javascript?.median ?? jsResult?.runtime_ms;
    if (!rustRuntime || !jsRuntime || rustRuntime === 0) return 'N/A';
    const speedup = jsRuntime / rustRuntime;
    return `${speedup.toFixed(2)}x`;
  };

  const rustComparisonRuntime = metricsBenchmark?.rust?.median ?? rustResult?.runtime_ms ?? null;
  const jsComparisonRuntime = metricsBenchmark?.javascript?.median ?? jsResult?.runtime_ms ?? null;
  const comparisonPercent =
    rustComparisonRuntime && jsComparisonRuntime
      ? ((jsComparisonRuntime - rustComparisonRuntime) / jsComparisonRuntime) * 100
      : null;

  const renderResultCard = (
    title: string,
    result: RunResult | null,
    color: string,
    stats: BenchmarkStats | null,
    runs: number | null
  ) => {
    if (!result) {
      return (
        <div style={{ ...styles.card, borderColor: color }}>
          <h3 style={{ ...styles.cardTitle, color }}>{title}</h3>
          <p style={styles.noData}>No data - run algorithm first</p>
        </div>
      );
    }

    if (!result.success) {
      return (
        <div style={{ ...styles.card, borderColor: color }}>
          <h3 style={{ ...styles.cardTitle, color }}>{title}</h3>
          <p style={styles.error}>No path found!</p>
          <div style={styles.metric}>
            <span style={styles.metricLabel}>Nodes Explored:</span>
            <span style={styles.metricValue}>{result.visited_count}</span>
          </div>
          <div style={styles.metric}>
            <span style={styles.metricLabel}>Runtime:</span>
            <span style={styles.metricValue}>{formatNumber(result.runtime_ms)} ms</span>
          </div>
        </div>
      );
    }

    const runtimeRows = stats
      ? [
          {
            label: `Median Runtime${runs ? ` (${runs} runs)` : ''}`,
            value: `${formatNumber(stats.median)} ms`,
            highlight: true,
          },
          { label: 'Average Runtime', value: `${formatNumber(stats.average)} ms` },
          { label: 'Min Runtime', value: `${formatNumber(stats.min)} ms` },
          { label: 'Max Runtime', value: `${formatNumber(stats.max)} ms` },
        ]
      : [
          {
            label: 'Runtime',
            value: `${formatNumber(result.runtime_ms)} ms`,
            highlight: true,
          },
        ];

    return (
      <div style={{ ...styles.card, borderColor: color }}>
        <h3 style={{ ...styles.cardTitle, color }}>{title}</h3>
        
        <div style={styles.successBadge}>✓ Path Found</div>
        
        <div style={styles.metricsGrid}>
          {runtimeRows.map((row) => (
            <div key={row.label} style={styles.metric}>
              <span style={styles.metricLabel}>{row.label}:</span>
              <span
                style={{
                  ...styles.metricValue,
                  ...(row.highlight ? styles.highlight : {}),
                }}
              >
                {row.value}
              </span>
            </div>
          ))}
          
          <div style={styles.metric}>
            <span style={styles.metricLabel}>Path Length:</span>
            <span style={styles.metricValue}>{result.path_length}</span>
          </div>
          
          <div style={styles.metric}>
            <span style={styles.metricLabel}>Path Cost:</span>
            <span style={styles.metricValue}>{formatNumber(result.path_cost)}</span>
          </div>
          
          <div style={styles.metric}>
            <span style={styles.metricLabel}>Nodes Explored:</span>
            <span style={styles.metricValue}>{result.visited_count}</span>
          </div>
          
          <div style={styles.metric}>
            <span style={styles.metricLabel}>Expansions:</span>
            <span style={styles.metricValue}>{result.expansions}</span>
          </div>
          
          <div style={styles.metric}>
            <span style={styles.metricLabel}>Peak Open Set:</span>
            <span style={styles.metricValue}>{result.peak_open_set_size}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderBenchmarkStats = (label: string, stats: BenchmarkStats | null, color: string) => {
    if (!stats) {
      return (
        <div style={styles.benchmarkCard}>
          <h4 style={{ ...styles.benchmarkTitle, color }}>{label}</h4>
          <p style={styles.noData}>No benchmark data</p>
        </div>
      );
    }

    return (
      <div style={styles.benchmarkCard}>
        <h4 style={{ ...styles.benchmarkTitle, color }}>{label}</h4>
        <div style={styles.benchmarkGrid}>
          <div style={styles.benchmarkMetric}>
            <span style={styles.metricLabel}>Median:</span>
            <span style={styles.metricValue}>{formatNumber(stats.median)} ms</span>
          </div>
          <div style={styles.benchmarkMetric}>
            <span style={styles.metricLabel}>Average:</span>
            <span style={styles.metricValue}>{formatNumber(stats.average)} ms</span>
          </div>
          <div style={styles.benchmarkMetric}>
            <span style={styles.metricLabel}>Min:</span>
            <span style={styles.metricValue}>{formatNumber(stats.min)} ms</span>
          </div>
          <div style={styles.benchmarkMetric}>
            <span style={styles.metricLabel}>Max:</span>
            <span style={styles.metricValue}>{formatNumber(stats.max)} ms</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>Performance Metrics</h2>

      {metricsBenchmarkRunning && (
        <div style={styles.metricsStatus}>Calculating aggregate metrics ({aggregateRunCount} runs)…</div>
      )}
      
      <div style={styles.cardsContainer}>
        {showComparison ? (
          <>
            {renderResultCard(
              'Rust/WASM',
              rustResult,
              '#e67e22',
              metricsBenchmark?.rust ?? null,
              metricsBenchmark?.runs ?? null
            )}
            {renderResultCard(
              'JavaScript',
              jsResult,
              '#3498db',
              metricsBenchmark?.javascript ?? null,
              metricsBenchmark?.runs ?? null
            )}
          </>
        ) : (
          renderResultCard(
            'Results',
            rustResult || jsResult,
            '#9b59b6',
            (rustResult ? metricsBenchmark?.rust : metricsBenchmark?.javascript) ?? null,
            metricsBenchmark?.runs ?? null
          )
        )}
      </div>

      {showComparison && rustResult && jsResult && rustResult.success && jsResult.success && (
        <div style={styles.comparisonCard}>
          <h3 style={styles.comparisonTitle}>Comparison</h3>
          <div style={styles.speedup}>
            <span style={styles.speedupLabel}>Rust/WASM Speedup:</span>
            <span style={styles.speedupValue}>{calculateSpeedup()}</span>
          </div>
          <div style={styles.comparisonDetails}>
            <div>
              {comparisonPercent !== null ? (
                <>
                  Rust was <strong>{formatNumber(comparisonPercent)}%</strong> faster
                </>
              ) : (
                'Rust speedup unavailable'
              )}
            </div>
          </div>
        </div>
      )}

      <div style={styles.benchmarkSection}>
        <h3 style={styles.benchmarkHeading}>Timed Benchmark</h3>
        {timedBenchmarkRunning ? (
          <div style={styles.benchmarkStatus}>Running timed benchmark...</div>
        ) : timedBenchmark ? (
          <>
            <div style={styles.benchmarkSummary}>
              Runs: <strong>{timedBenchmark.runs}</strong> | Grid: {timedBenchmark.grid.width}×{timedBenchmark.grid.height} |
              &nbsp;Captured at {new Date(timedBenchmark.timestamp).toLocaleTimeString()}
            </div>
            <div style={styles.benchmarkCards}>
              {renderBenchmarkStats('Rust/WASM', timedBenchmark.rust, '#e67e22')}
              {renderBenchmarkStats('JavaScript', timedBenchmark.javascript, '#3498db')}
            </div>
          </>
        ) : (
          <div style={styles.benchmarkStatus}>No timed benchmark run yet</div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: '20px',
    backgroundColor: '#ecf0f1',
    borderRadius: '8px',
  } as React.CSSProperties,
  heading: {
    margin: '0 0 16px 0',
    fontSize: '24px',
    fontWeight: 'bold',
    color: '#2c3e50',
  } as React.CSSProperties,
  metricsStatus: {
    padding: '12px',
    backgroundColor: '#dfe6e9',
    borderRadius: '6px',
    color: '#2c3e50',
    fontSize: '14px',
    marginBottom: '12px',
    textAlign: 'center',
  } as React.CSSProperties,
  cardsContainer: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
    gap: '16px',
    marginBottom: '16px',
  } as React.CSSProperties,
  card: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    borderLeft: '4px solid',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  } as React.CSSProperties,
  cardTitle: {
    margin: '0 0 12px 0',
    fontSize: '18px',
    fontWeight: 'bold',
  } as React.CSSProperties,
  noData: {
    color: '#7f8c8d',
    fontStyle: 'italic',
  } as React.CSSProperties,
  error: {
    color: '#e74c3c',
    fontWeight: 'bold',
    marginBottom: '12px',
  } as React.CSSProperties,
  successBadge: {
    display: 'inline-block',
    padding: '4px 12px',
    backgroundColor: '#27ae60',
    color: 'white',
    borderRadius: '12px',
    fontSize: '12px',
    fontWeight: 'bold',
    marginBottom: '12px',
  } as React.CSSProperties,
  metricsGrid: {
    display: 'grid',
    gap: '8px',
  } as React.CSSProperties,
  metric: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid #ecf0f1',
  } as React.CSSProperties,
  metricLabel: {
    fontSize: '14px',
    color: '#7f8c8d',
  } as React.CSSProperties,
  metricValue: {
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#2c3e50',
  } as React.CSSProperties,
  highlight: {
    color: '#e67e22',
    fontSize: '16px',
  } as React.CSSProperties,
  comparisonCard: {
    backgroundColor: 'white',
    padding: '20px',
    borderRadius: '8px',
    boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  } as React.CSSProperties,
  comparisonTitle: {
    margin: '0 0 12px 0',
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#2c3e50',
  } as React.CSSProperties,
  speedup: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px',
    backgroundColor: '#27ae60',
    color: 'white',
    borderRadius: '8px',
    marginBottom: '12px',
  } as React.CSSProperties,
  speedupLabel: {
    fontSize: '16px',
    fontWeight: '500',
  } as React.CSSProperties,
  speedupValue: {
    fontSize: '24px',
    fontWeight: 'bold',
  } as React.CSSProperties,
  comparisonDetails: {
    fontSize: '14px',
    color: '#7f8c8d',
    textAlign: 'center',
  } as React.CSSProperties,
  benchmarkSection: {
    marginTop: '20px',
    paddingTop: '16px',
    borderTop: '1px solid #bdc3c7',
  } as React.CSSProperties,
  benchmarkHeading: {
    margin: '0 0 12px 0',
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#2c3e50',
  } as React.CSSProperties,
  benchmarkStatus: {
    padding: '12px',
    backgroundColor: '#dfe6e9',
    borderRadius: '6px',
    color: '#2c3e50',
    fontSize: '14px',
    textAlign: 'center',
  } as React.CSSProperties,
  benchmarkSummary: {
    fontSize: '14px',
    color: '#34495e',
    marginBottom: '12px',
  } as React.CSSProperties,
  benchmarkCards: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: '12px',
  } as React.CSSProperties,
  benchmarkCard: {
    backgroundColor: 'white',
    padding: '16px',
    borderRadius: '8px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  } as React.CSSProperties,
  benchmarkTitle: {
    margin: '0 0 10px 0',
    fontSize: '16px',
    fontWeight: 'bold',
  } as React.CSSProperties,
  benchmarkGrid: {
    display: 'grid',
    gap: '6px',
  } as React.CSSProperties,
  benchmarkMetric: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '14px',
    color: '#2c3e50',
  } as React.CSSProperties,
};

