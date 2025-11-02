# 🚀 Pathfinding Visualizer - Rust/WASM + TypeScript

An interactive, browser-based pathfinding visualizer that demonstrates **A*** and **Dijkstra** algorithms with side-by-side **Rust/WebAssembly** vs **JavaScript** performance comparison.

## ✨ Features

### Core Functionality
- **🎯 Interactive Grid Editor**: Click and drag to draw walls, place weighted terrain, and set start/goal positions
- **⚡ Dual Implementation**: Compare Rust/WASM performance against pure JavaScript
- **🎬 Animated Visualization**: Watch the algorithm explore the grid in real-time
- **📊 Performance Metrics**: Detailed benchmarks including runtime, nodes explored, path cost, and more
- **🎨 Multiple Heuristics**: Manhattan, Euclidean, Octile, and Weighted distance metrics
- **🎮 Multiple Presets**: Maze, open field, random obstacles, weighted terrain, narrow corridor

### Algorithm Support
- **A*** (A-Star): Optimal pathfinding with configurable heuristics
- **Dijkstra**: Uniform-cost search (A* with zero heuristic)
- **Diagonal Movement**: Optional 8-directional movement with proper costs
- **Weighted Terrain**: Support for cells with variable traversal costs

### Visualization & Controls
- **Animation Controls**: Play, pause, step-by-step, variable speed (0.25x to 4x)
- **Real-time Rendering**: Canvas-based grid with color-coded cell states
- **Comparison Mode**: Side-by-side Rust vs JavaScript metrics
- **Export Options**: Save results as JSON or PNG snapshot

## 🛠️ Tech Stack

### Backend (Algorithm Core)
- **Rust** - High-performance pathfinding implementation
- **wasm-bindgen** - Rust ↔ JavaScript interop
- **serde/serde_json** - Structured data serialization
- **wasm-pack** - WASM build tooling

### Frontend
- **TypeScript** - Type-safe application logic
- **React 18** - UI framework
- **Zustand** - Lightweight state management
- **Vite** - Fast build tool and dev server
- **Canvas 2D** - High-performance grid rendering

## 📦 Installation

### Prerequisites
- **Node.js** (v18 or later)
- **Rust** (latest stable) - Install from [rustup.rs](https://rustup.rs/)
- **wasm-pack** - Install via `cargo install wasm-pack`

### Setup

```bash
# Clone the repository
git clone <repository-url>
cd rust_pathfinder

# Install JavaScript dependencies
npm install

# Build Rust/WASM module
npm run build:wasm

# Start development server
npm run dev
```

The app will be available at `http://localhost:3000`

## 🚀 Build for Production

```bash
# Build both WASM and frontend
npm run build:all

# Preview production build
npm run preview
```

## 📖 Usage

### Basic Workflow
1. **Select a Tool** (left sidebar):
   - 🧱 Wall - Block pathfinding
   - ⚖️ Weight - Add traversal cost (2.5x)
   - 🧽 Erase - Clear cells
   - 🟢 Start - Set starting position
   - 🔴 Goal - Set goal position

2. **Choose Algorithm Settings** (right sidebar):
   - Algorithm: A* or Dijkstra
   - Heuristic: Manhattan, Euclidean, Octile, Weighted
   - Weight Factor: Adjust heuristic influence (0.1 - 5.0)
   - Diagonal Movement: Enable/disable 8-directional movement

3. **Apply a Preset** (optional):
   - Open Field - Clear grid
   - Maze - Recursive division maze
   - Obstacles - Random walls
   - Weighted Terrain - Variable cost regions
   - Narrow Corridor - Winding passage

4. **Run & Visualize**:
   - Click "Run" to execute pathfinding
   - Watch the animation or adjust speed
   - Use "Step" for frame-by-frame analysis
   - "Reset" to clear results

5. **Analyze Performance**:
   - View detailed metrics (runtime, expansions, path cost)
   - Compare Rust/WASM vs JavaScript
   - See speedup multiplier

6. **Export Results**:
   - 📄 Export JSON - Save grid, config, and results
   - 🖼️ Export PNG - Capture grid visualization

## 🎯 Performance Targets

Based on the product spec:

- **Time-to-first-path**: < 200ms for 100×60 grid (Rust/WASM, warm)
- **Rust/WASM speedup**: 2x or better vs JavaScript on large grids (10k-50k nodes)
- **Animation**: 30 fps base, adjustable 0.25x to 4x

## 📊 Metrics Explained

- **Runtime (ms)**: Total execution time from start to completion
- **Path Length**: Number of cells in the final path
- **Path Cost**: Sum of traversal costs (considers weights and diagonal movement)
- **Nodes Explored**: Total cells visited during search
- **Expansions**: Number of times a node was popped from the open set
- **Peak Open Set Size**: Maximum size of the priority queue

## 🧪 Algorithm Details

### A* (A-Star)
- **Optimal**: Guaranteed shortest path with admissible heuristic
- **Informed**: Uses heuristic to guide search toward goal
- **Formula**: `f(n) = g(n) + h(n)` where:
  - `g(n)` = actual cost from start to node n
  - `h(n)` = estimated cost from n to goal
  - `f(n)` = total estimated cost

### Dijkstra
- **Optimal**: Always finds shortest path
- **Uninformed**: Explores uniformly in all directions
- **Special Case**: A* with `h(n) = 0`

### Heuristics
- **Manhattan**: `|dx| + |dy|` - Best for 4-directional grids
- **Euclidean**: `√(dx² + dy²)` - Straight-line distance
- **Octile**: Optimized for 8-directional movement
- **Weighted**: Manhattan × 1.5 - Faster but less optimal

## 🎨 Color Legend

- ⬜ **White** - Free/unvisited cell
- 🟦 **Dark Blue** - Wall (impassable)
- 🟧 **Orange** - Weighted terrain (higher cost)
- 🟦 **Light Blue** - Visited during search
- 🟪 **Purple** - Final path
- 🟢 **Green** - Start position
- 🔴 **Red** - Goal position

## 🔧 Project Structure

```
rust_pathfinder/
├── src/
│   └── lib.rs              # Rust algorithm implementation
├── www/
│   ├── main.tsx            # React entry point
│   ├── App.tsx             # Main app component
│   ├── store.ts            # Zustand state management
│   ├── types.ts            # TypeScript type definitions
│   ├── presets.ts          # Grid preset generators
│   ├── wasm-loader.ts      # WASM initialization
│   ├── algorithms/
│   │   └── javascript.ts   # JavaScript A* implementation
│   └── components/
│       ├── GridCanvas.tsx  # Grid rendering & interaction
│       ├── Controls.tsx    # Algorithm controls
│       ├── BenchmarkPanel.tsx  # Performance metrics
│       └── Toolbar.tsx     # Drawing tools & export
├── Cargo.toml              # Rust dependencies
├── package.json            # Node dependencies
└── vite.config.ts          # Vite configuration
```

## 🐛 Troubleshooting

### WASM module fails to load
- Ensure `wasm-pack` is installed: `cargo install wasm-pack`
- Rebuild WASM: `npm run build:wasm`
- Check browser console for specific errors
- App will fall back to JavaScript-only mode

### Poor performance
- Use a modern browser (Chrome, Firefox, Edge, Safari 14+)
- Enable hardware acceleration
- Reduce grid size for smoother animation
- Try "Timed run" without animation for pure benchmark

### Canvas rendering issues
- Ensure browser supports Canvas 2D
- Check for browser extensions blocking canvas
- Try different zoom levels

## 🚧 Future Enhancements

- **WebGPU Rendering**: Heatmap visualization for large grids
- **Bidirectional A***: Search from both start and goal
- **Jump Point Search**: Optimized for uniform grids
- **Step-through Debugger**: Inspect open/closed sets
- **Shareable URLs**: Encode grid state in URL
- **Keyboard Controls**: Accessibility improvements

## 📄 License

This project is open source and available under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## 📚 References

- [A* Pathfinding Algorithm](https://en.wikipedia.org/wiki/A*_search_algorithm)
- [Dijkstra's Algorithm](https://en.wikipedia.org/wiki/Dijkstra%27s_algorithm)
- [WebAssembly](https://webassembly.org/)
- [Rust and WebAssembly](https://rustwasm.github.io/)

