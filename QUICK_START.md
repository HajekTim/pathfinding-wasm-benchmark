# Quick Start Guide

## 🚀 Running the Application

The development server should already be running! Open your browser and navigate to:

```
http://localhost:3000
```

If the server is not running, start it with:
```bash
npm run dev
```

## 🎮 How to Use

### Basic Usage (5 Steps)

1. **Select a Tool** (left sidebar)
   - Click on Wall, Weight, Erase, Start, or Goal

2. **Draw on the Grid**
   - Click and drag to draw walls or weights
   - Click once to place Start or Goal

3. **Choose Algorithm Settings** (right sidebar)
   - Select A* or Dijkstra
   - Pick a heuristic (Manhattan, Euclidean, etc.)
   - Adjust weight factor if desired

4. **Click "Run"**
   - Watch the algorithm explore the grid
   - See real-time animation of the search

5. **View Results**
   - Check the benchmark panel for performance metrics
   - Compare Rust/WASM vs JavaScript (if enabled)

### Quick Experiments

**Try a Maze**:
1. Click "Maze" preset (right sidebar)
2. Click "Run"
3. Watch A* find the shortest path!

**Compare Algorithms**:
1. Run A* with Manhattan heuristic
2. Note the runtime and nodes explored
3. Switch to Dijkstra
4. Click "Run" again
5. Compare the metrics!

**Compare Rust vs JavaScript**:
1. Enable "Show Rust vs JavaScript Comparison" (right sidebar)
2. Click "Run"
3. See the speedup in the benchmark panel!

**Try Different Heuristics**:
1. Run with Manhattan
2. Note the path and runtime
3. Switch to Euclidean
4. Run again and compare!

### Controls Reference

**Animation Controls**:
- **Run**: Execute pathfinding and start animation
- **Step**: Move one frame forward in animation
- **Play/Pause**: Toggle animation playback
- **Reset**: Clear results and start over
- **Speed Slider**: Adjust animation speed (0.25x - 4x)

**Drawing Tools** (left sidebar):
- 🧱 **Wall**: Creates impassable obstacles
- ⚖️ **Weight**: Adds terrain with 2.5x traversal cost
- 🧽 **Erase**: Clears cells back to free
- 🟢 **Start**: Sets starting position (green)
- 🔴 **Goal**: Sets target position (red)

**Presets** (right sidebar):
- **Open Field**: Clear, empty grid
- **Maze**: Complex recursive division maze
- **Obstacles**: Randomly placed walls (20% coverage)
- **Weighted Terrain**: Areas with variable costs
- **Narrow Corridor**: Winding passage

**Export** (left sidebar):
- 📄 **Export JSON**: Save complete state
- 🖼️ **Export PNG**: Save grid visualization

### Pro Tips

1. **Large Grids**: Disable animation for faster pure performance testing
2. **Diagonal Movement**: Enable for more realistic pathfinding
3. **Weight Factor**: Increase for faster but less optimal paths
4. **Step Mode**: Use "Step" to understand the algorithm in detail
5. **Comparison**: Always keep comparison enabled to see WASM benefits!

## 🎨 Color Legend

| Color | Meaning |
|-------|---------|
| ⬜ White | Free/unvisited cell |
| 🟦 Dark Blue | Wall (impassable) |
| 🟧 Orange | Weighted terrain (2.5x cost) |
| 🟦 Light Blue | Visited during search |
| 🟪 Purple | Final path |
| 🟢 Green | Start position |
| 🔴 Red | Goal position |

## 📊 Understanding Metrics

**Runtime**: How long the algorithm took (milliseconds)
**Path Length**: Number of cells in the final path
**Path Cost**: Total cost considering weights and diagonal moves
**Nodes Explored**: How many cells were visited
**Expansions**: How many times cells were removed from open set
**Peak Open Set**: Maximum size of the priority queue

Lower numbers = more efficient algorithm!

## 🐛 Troubleshooting

**"WASM module not loaded"**:
- Check browser console for errors
- App will use JavaScript fallback (still works!)
- Rebuild WASM: `npm run build:wasm`

**Animation is choppy**:
- Reduce animation speed
- Try a smaller grid
- Close other tabs

**Can't see the path**:
- Make sure there IS a path (no walls blocking)
- Wait for animation to complete
- Check "success" indicator in benchmark panel

**Grid not responding**:
- Check that you have a tool selected
- Make sure you're clicking on the grid canvas
- Refresh the page if needed

## ⌨️ Keyboard Shortcuts (Coming Soon)

Currently mouse-only, but keyboard shortcuts are planned!

## 🎯 Fun Challenges

1. **Speedrun**: How fast can you create a solvable maze?
2. **Efficiency Test**: Can you make A* explore fewer nodes than Dijkstra?
3. **Weight Master**: Create a scenario where weighted heuristic is fastest
4. **Corridor Challenge**: See how algorithms handle narrow passages
5. **WASM vs JS**: What's the biggest speedup you can achieve?

## 📚 Learn More

- Read [README.md](README.md) for detailed documentation
- Check [CONTRIBUTING.md](CONTRIBUTING.md) for development guide
- See [CHANGELOG.md](CHANGELOG.md) for version history

## 🎉 Have Fun!

Experiment, learn, and enjoy watching algorithms solve mazes!

---

**Need Help?** Open an issue on GitHub or check the documentation.

