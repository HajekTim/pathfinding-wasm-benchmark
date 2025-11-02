import React from 'react';
import { useStore } from '../store';
import type { ToolType } from '../types';

interface ToolbarProps {
  onExportJSON: () => void;
  onExportPNG: () => void;
}

export function Toolbar({ onExportJSON, onExportPNG }: ToolbarProps) {
  const currentTool = useStore((state) => state.currentTool);
  const setCurrentTool = useStore((state) => state.setCurrentTool);

  const tools: Array<{ type: ToolType; label: string; icon: string; color: string }> = [
    { type: 'wall', label: 'Wall', icon: '🧱', color: '#2c3e50' },
    { type: 'weight', label: 'Weight', icon: '⚖️', color: '#f39c12' },
    { type: 'erase', label: 'Erase', icon: '🧽', color: '#95a5a6' },
    { type: 'start', label: 'Start', icon: '🟢', color: '#27ae60' },
    { type: 'goal', label: 'Goal', icon: '🔴', color: '#e74c3c' },
  ];

  return (
    <div style={styles.container}>
      <div style={styles.section}>
        <h3 style={styles.heading}>Drawing Tools</h3>
        <div style={styles.toolGrid}>
          {tools.map((tool) => (
            <button
              key={tool.type}
              onClick={() => setCurrentTool(tool.type)}
              style={{
                ...styles.toolButton,
                ...(currentTool === tool.type ? styles.toolButtonActive : {}),
                borderColor: tool.color,
              }}
            >
              <span style={styles.toolIcon}>{tool.icon}</span>
              <span style={styles.toolLabel}>{tool.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div style={styles.section}>
        <h3 style={styles.heading}>Export</h3>
        <div style={styles.exportButtons}>
          <button onClick={onExportJSON} style={styles.exportButton}>
            📄 Export JSON
          </button>
          <button onClick={onExportPNG} style={styles.exportButton}>
            🖼️ Export PNG
          </button>
        </div>
      </div>

      <div style={styles.legend}>
        <h4 style={styles.legendHeading}>Legend</h4>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendColor, backgroundColor: '#ffffff', border: '1px solid #bdc3c7' }} />
          <span>Free</span>
        </div>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendColor, backgroundColor: '#2c3e50' }} />
          <span>Wall</span>
        </div>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendColor, backgroundColor: '#f39c12' }} />
          <span>Weighted</span>
        </div>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendColor, backgroundColor: '#3498db' }} />
          <span>Visited</span>
        </div>
        <div style={styles.legendItem}>
          <div style={{ ...styles.legendColor, backgroundColor: '#9b59b6' }} />
          <span>Path</span>
        </div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: '20px',
    backgroundColor: '#ecf0f1',
    borderRadius: '8px',
    maxWidth: '300px',
  } as React.CSSProperties,
  section: {
    marginBottom: '24px',
  } as React.CSSProperties,
  heading: {
    margin: '0 0 12px 0',
    fontSize: '18px',
    fontWeight: 'bold',
    color: '#2c3e50',
  } as React.CSSProperties,
  toolGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr',
    gap: '8px',
  } as React.CSSProperties,
  toolButton: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px',
    fontSize: '14px',
    border: '2px solid',
    borderRadius: '8px',
    cursor: 'pointer',
    backgroundColor: 'white',
    transition: 'all 0.2s',
  } as React.CSSProperties,
  toolButtonActive: {
    backgroundColor: '#34495e',
    color: 'white',
    transform: 'scale(1.05)',
  } as React.CSSProperties,
  toolIcon: {
    fontSize: '20px',
  } as React.CSSProperties,
  toolLabel: {
    fontWeight: '500',
  } as React.CSSProperties,
  exportButtons: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  } as React.CSSProperties,
  exportButton: {
    padding: '10px 16px',
    fontSize: '14px',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    backgroundColor: '#3498db',
    color: 'white',
    transition: 'background-color 0.2s',
  } as React.CSSProperties,
  legend: {
    padding: '16px',
    backgroundColor: 'white',
    borderRadius: '8px',
  } as React.CSSProperties,
  legendHeading: {
    margin: '0 0 12px 0',
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#2c3e50',
  } as React.CSSProperties,
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '8px',
    fontSize: '13px',
    color: '#34495e',
  } as React.CSSProperties,
  legendColor: {
    width: '20px',
    height: '20px',
    borderRadius: '4px',
  } as React.CSSProperties,
};

