use wasm_bindgen::prelude::*;
use serde::{Deserialize, Serialize};
use std::cmp::Ordering;
use std::collections::{BinaryHeap, HashMap};
use js_sys::{Float64Array, Uint8Array};
use serde_wasm_bindgen::{from_value, to_value};
use std::cell::RefCell;

// Cell types
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum CellType {
    Free,
    Wall,
    Weighted,
}

// Heuristic types
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum HeuristicType {
    Manhattan,
    Euclidean,
    Octile,
    Weighted,
}

// Algorithm types
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum AlgorithmType {
    AStar,
    Dijkstra,
}

// Grid cell
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Cell {
    pub cell_type: CellType,
    pub weight: f64,
}

// Grid structure
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Grid {
    pub width: usize,
    pub height: usize,
    pub cells: Vec<Cell>,
    pub start: (usize, usize),
    pub goal: (usize, usize),
}

#[derive(Clone)]
struct StoredGrid {
    width: usize,
    height: usize,
    cell_types: Vec<u8>,
    weights: Vec<f64>,
    start: (usize, usize),
    goal: (usize, usize),
}

impl StoredGrid {
    fn from_arrays(
        cell_types: &[u8],
        weights: &[f64],
        width: usize,
        height: usize,
        start: (usize, usize),
        goal: (usize, usize),
    ) -> Option<Self> {
        if cell_types.len() != width * height || weights.len() != width * height {
            return None;
        }

        let mut normalized_weights = Vec::with_capacity(weights.len());
        for (idx, code) in cell_types.iter().enumerate() {
            let weight = match code {
                2 => weights[idx].max(1.0),
                _ => 1.0,
            };
            normalized_weights.push(weight);
        }

        Some(Self {
            width,
            height,
            cell_types: cell_types.to_vec(),
            weights: normalized_weights,
            start,
            goal,
        })
    }

    fn to_grid(&self) -> Grid {
        let mut cells = Vec::with_capacity(self.cell_types.len());
        for idx in 0..self.cell_types.len() {
            let cell_type = cell_type_from_code(self.cell_types[idx]);
            let weight = if cell_type == CellType::Weighted {
                self.weights[idx]
            } else {
                1.0
            };
            cells.push(Cell { cell_type, weight });
        }

        Grid {
            width: self.width,
            height: self.height,
            cells,
            start: self.start,
            goal: self.goal,
        }
    }
}

thread_local! {
    static GRID_STORE: RefCell<Vec<Option<StoredGrid>>> = RefCell::new(Vec::new());
}

impl Grid {
    pub fn new(width: usize, height: usize) -> Self {
        let cells = vec![
            Cell {
                cell_type: CellType::Free,
                weight: 1.0,
            };
            width * height
        ];
        Grid {
            width,
            height,
            cells,
            start: (0, 0),
            goal: (width - 1, height - 1),
        }
    }

    pub fn get_cell(&self, x: usize, y: usize) -> Option<&Cell> {
        if x < self.width && y < self.height {
            Some(&self.cells[y * self.width + x])
        } else {
            None
        }
    }

    pub fn set_cell(&mut self, x: usize, y: usize, cell: Cell) {
        if x < self.width && y < self.height {
            self.cells[y * self.width + x] = cell;
        }
    }

    pub fn get_neighbors(&self, pos: (usize, usize), diagonal: bool) -> Vec<(usize, usize)> {
        let (x, y) = pos;
        let mut neighbors = Vec::new();

        // Cardinal directions
        let directions = [
            (0, -1), // up
            (1, 0),  // right
            (0, 1),  // down
            (-1, 0), // left
        ];

        for (dx, dy) in directions.iter() {
            let nx = x as i32 + dx;
            let ny = y as i32 + dy;
            if nx >= 0 && ny >= 0 && nx < self.width as i32 && ny < self.height as i32 {
                let nx = nx as usize;
                let ny = ny as usize;
                if let Some(cell) = self.get_cell(nx, ny) {
                    if cell.cell_type != CellType::Wall {
                        neighbors.push((nx, ny));
                    }
                }
            }
        }

        // Diagonal directions
        if diagonal {
            let diag_directions = [
                (-1, -1), // up-left
                (1, -1),  // up-right
                (1, 1),   // down-right
                (-1, 1),  // down-left
            ];

            for (dx, dy) in diag_directions.iter() {
                let nx = x as i32 + dx;
                let ny = y as i32 + dy;
                if nx >= 0 && ny >= 0 && nx < self.width as i32 && ny < self.height as i32 {
                    let nx = nx as usize;
                    let ny = ny as usize;
                    if let Some(cell) = self.get_cell(nx, ny) {
                        if cell.cell_type != CellType::Wall {
                            neighbors.push((nx, ny));
                        }
                    }
                }
            }
        }

        neighbors
    }
}

// Run configuration
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RunConfig {
    pub algorithm: AlgorithmType,
    pub heuristic: HeuristicType,
    pub diagonal_allowed: bool,
    pub weight_factor: f64,
}

// Path step for animation
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PathStep {
    pub x: usize,
    pub y: usize,
    pub g: f64,
    pub h: f64,
    pub f: f64,
}

// Run result
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RunResult {
    pub path: Vec<(usize, usize)>,
    pub path_length: usize,
    pub path_cost: f64,
    pub visited: Vec<(usize, usize)>,
    pub visited_count: usize,
    pub expansions: usize,
    pub runtime_ms: f64,
    pub peak_open_set_size: usize,
    pub steps: Vec<PathStep>,
    pub success: bool,
}

// Node for A* / Dijkstra
#[derive(Debug, Clone)]
struct Node {
    pos: (usize, usize),
    g: f64,
    h: f64,
    f: f64,
}

impl PartialEq for Node {
    fn eq(&self, other: &Self) -> bool {
        self.f == other.f
    }
}

impl Eq for Node {}

impl PartialOrd for Node {
    fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
        Some(self.cmp(other))
    }
}

impl Ord for Node {
    fn cmp(&self, other: &Self) -> Ordering {
        // Reverse order for min-heap
        other.f.partial_cmp(&self.f).unwrap_or(Ordering::Equal)
    }
}

// Heuristic functions
fn calculate_heuristic(
    pos: (usize, usize),
    goal: (usize, usize),
    heuristic_type: HeuristicType,
    weight_factor: f64,
) -> f64 {
    let dx = (pos.0 as i32 - goal.0 as i32).abs() as f64;
    let dy = (pos.1 as i32 - goal.1 as i32).abs() as f64;

    match heuristic_type {
        HeuristicType::Manhattan => (dx + dy) * weight_factor,
        HeuristicType::Euclidean => ((dx * dx + dy * dy).sqrt()) * weight_factor,
        HeuristicType::Octile => {
            let d = 1.0;
            let d2 = 1.414; // sqrt(2)
            (d * (dx + dy) + (d2 - 2.0 * d) * dx.min(dy)) * weight_factor
        }
        HeuristicType::Weighted => (dx + dy) * weight_factor * 1.5,
    }
}

// A* implementation
fn astar(grid: &Grid, config: &RunConfig) -> RunResult {
    let start_time = js_sys::Date::now();
    
    let mut open_set = BinaryHeap::new();
    let mut came_from: HashMap<(usize, usize), (usize, usize)> = HashMap::new();
    let mut g_score: HashMap<(usize, usize), f64> = HashMap::new();
    let mut visited: Vec<(usize, usize)> = Vec::new();
    let mut steps: Vec<PathStep> = Vec::new();
    let mut peak_open_set_size = 0;
    let mut expansions = 0;

    let h_start = calculate_heuristic(grid.start, grid.goal, config.heuristic, config.weight_factor);
    g_score.insert(grid.start, 0.0);
    open_set.push(Node {
        pos: grid.start,
        g: 0.0,
        h: h_start,
        f: h_start,
    });

    while let Some(current_node) = open_set.pop() {
        let current = current_node.pos;
        
        peak_open_set_size = peak_open_set_size.max(open_set.len() + 1);
        expansions += 1;

        if !visited.contains(&current) {
            visited.push(current);
            steps.push(PathStep {
                x: current.0,
                y: current.1,
                g: current_node.g,
                h: current_node.h,
                f: current_node.f,
            });
        }

        if current == grid.goal {
            // Reconstruct path
            let mut path = Vec::new();
            let mut current_pos = current;
            path.push(current_pos);
            
            while let Some(&prev) = came_from.get(&current_pos) {
                path.push(prev);
                current_pos = prev;
            }
            
            path.reverse();
            
            let path_cost = *g_score.get(&grid.goal).unwrap_or(&0.0);
            let runtime_ms = js_sys::Date::now() - start_time;
            let visited_count = visited.len();

            return RunResult {
                path: path.clone(),
                path_length: path.len(),
                path_cost,
                visited,
                visited_count,
                expansions,
                runtime_ms,
                peak_open_set_size,
                steps,
                success: true,
            };
        }

        let current_g = *g_score.get(&current).unwrap_or(&f64::INFINITY);

        for neighbor in grid.get_neighbors(current, config.diagonal_allowed) {
            if let Some(cell) = grid.get_cell(neighbor.0, neighbor.1) {
                let dx = (neighbor.0 as i32 - current.0 as i32).abs();
                let dy = (neighbor.1 as i32 - current.1 as i32).abs();
                let is_diagonal = dx == 1 && dy == 1;
                let move_cost = if is_diagonal { 1.414 } else { 1.0 } * cell.weight;
                
                let tentative_g = current_g + move_cost;
                let neighbor_g = *g_score.get(&neighbor).unwrap_or(&f64::INFINITY);

                if tentative_g < neighbor_g {
                    came_from.insert(neighbor, current);
                    g_score.insert(neighbor, tentative_g);
                    
                    let h = calculate_heuristic(neighbor, grid.goal, config.heuristic, config.weight_factor);
                    let f = tentative_g + h;
                    
                    open_set.push(Node {
                        pos: neighbor,
                        g: tentative_g,
                        h,
                        f,
                    });
                }
            }
        }
    }

    let runtime_ms = js_sys::Date::now() - start_time;
    let visited_count = visited.len();

    RunResult {
        path: Vec::new(),
        path_length: 0,
        path_cost: 0.0,
        visited,
        visited_count,
        expansions,
        runtime_ms,
        peak_open_set_size,
        steps,
        success: false,
    }
}

// Dijkstra implementation (A* with zero heuristic)
fn dijkstra(grid: &Grid, config: &RunConfig) -> RunResult {
    let mut dijkstra_config = config.clone();
    dijkstra_config.weight_factor = 0.0; // Zero out heuristic
    astar(grid, &dijkstra_config)
}

fn astar_timed_raw(
    cell_types: &[u8],
    weights: &[f64],
    width: usize,
    height: usize,
    start: (usize, usize),
    goal: (usize, usize),
    config: &RunConfig,
) -> f64 {
    let start_time = js_sys::Date::now();

    let total = width * height;
    let mut g_score = vec![f64::INFINITY; total];
    let mut visited = vec![false; total];
    let mut open_set = BinaryHeap::new();

    let start_idx = linear_index(width, start.0, start.1);
    let goal_idx = linear_index(width, goal.0, goal.1);

    let start_h = calculate_heuristic(start, goal, config.heuristic, config.weight_factor);
    g_score[start_idx] = 0.0;
    open_set.push(Node {
        pos: start,
        g: 0.0,
        h: start_h,
        f: start_h,
    });

    let width_i32 = width as i32;
    let height_i32 = height as i32;

    while let Some(current_node) = open_set.pop() {
        let (cx, cy) = current_node.pos;
        let current_idx = linear_index(width, cx, cy);

        if visited[current_idx] {
            continue;
        }
        visited[current_idx] = true;

        if current_idx == goal_idx {
            break;
        }

        let current_g = g_score[current_idx];

        let mut consider_neighbor = |nx: i32, ny: i32, is_diagonal: bool| {
            if nx < 0 || ny < 0 || nx >= width_i32 || ny >= height_i32 {
                return;
            }
            let nx_usize = nx as usize;
            let ny_usize = ny as usize;
            let neighbor_idx = linear_index(width, nx_usize, ny_usize);

            if cell_types[neighbor_idx] == 1 {
                return; // wall
            }

            let base_cost = if is_diagonal { 1.4142135623730951 } else { 1.0 };
            let weight = if cell_types[neighbor_idx] == 2 {
                weights[neighbor_idx]
            } else {
                1.0
            };

            let tentative_g = current_g + base_cost * weight;
            if tentative_g + 1e-9 < g_score[neighbor_idx] {
                g_score[neighbor_idx] = tentative_g;
                let neighbor_pos = (nx_usize, ny_usize);
                let h = if matches!(config.algorithm, AlgorithmType::Dijkstra) {
                    0.0
                } else {
                    calculate_heuristic(neighbor_pos, goal, config.heuristic, config.weight_factor)
                };

                open_set.push(Node {
                    pos: neighbor_pos,
                    g: tentative_g,
                    h,
                    f: tentative_g + h,
                });
            }
        };

        // Cardinal neighbors
        consider_neighbor(cx as i32, cy as i32 - 1, false);
        consider_neighbor(cx as i32 + 1, cy as i32, false);
        consider_neighbor(cx as i32, cy as i32 + 1, false);
        consider_neighbor(cx as i32 - 1, cy as i32, false);

        if config.diagonal_allowed {
            consider_neighbor(cx as i32 - 1, cy as i32 - 1, true);
            consider_neighbor(cx as i32 + 1, cy as i32 - 1, true);
            consider_neighbor(cx as i32 + 1, cy as i32 + 1, true);
            consider_neighbor(cx as i32 - 1, cy as i32 + 1, true);
        }
    }

    js_sys::Date::now() - start_time
}

fn astar_timed_stored(stored: &StoredGrid, config: &RunConfig) -> f64 {
    astar_timed_raw(
        &stored.cell_types,
        &stored.weights,
        stored.width,
        stored.height,
        stored.start,
        stored.goal,
        config,
    )
}

fn cell_type_from_code(code: u8) -> CellType {
    match code {
        1 => CellType::Wall,
        2 => CellType::Weighted,
        _ => CellType::Free,
    }
}

fn grid_from_typed_arrays(
    cell_types: &[u8],
    weights: &[f64],
    width: usize,
    height: usize,
    start: (usize, usize),
    goal: (usize, usize),
) -> Option<Grid> {
    if cell_types.len() != width * height || weights.len() != width * height {
        return None;
    }

    let mut cells = Vec::with_capacity(cell_types.len());
    for idx in 0..cell_types.len() {
        let cell_type = cell_type_from_code(cell_types[idx]);
        let weight = match cell_type {
            CellType::Weighted => weights[idx].max(1.0),
            _ => 1.0,
        };

        cells.push(Cell { cell_type, weight });
    }

    Some(Grid {
        width,
        height,
        cells,
        start,
        goal,
    })
}

fn linear_index(width: usize, x: usize, y: usize) -> usize {
    y * width + x
}

fn store_grid(stored: StoredGrid) -> u32 {
    GRID_STORE.with(|store| {
        let mut store = store.borrow_mut();
        for (idx, slot) in store.iter_mut().enumerate() {
            if slot.is_none() {
                *slot = Some(stored.clone());
                return idx as u32;
            }
        }
        store.push(Some(stored));
        (store.len() - 1) as u32
    })
}

fn drop_grid(handle: u32) -> bool {
    GRID_STORE.with(|store| {
        let mut store = store.borrow_mut();
        let idx = handle as usize;
        if idx >= store.len() {
            return false;
        }
        store[idx] = None;
        true
    })
}

fn with_grid_handle<R, F: FnOnce(&StoredGrid) -> R>(handle: u32, f: F) -> Option<R> {
    GRID_STORE.with(|store| {
        let store = store.borrow();
        let idx = handle as usize;
        store
            .get(idx)
            .and_then(|slot| slot.as_ref())
            .map(f)
    })
}

// WASM exports
#[wasm_bindgen]
pub fn run_pathfinding(grid_json: &str, config_json: &str) -> String {
    let grid: Grid = serde_json::from_str(grid_json).unwrap_or_else(|_| Grid::new(50, 30));
    let config: RunConfig = serde_json::from_str(config_json).unwrap_or_else(|_| RunConfig {
        algorithm: AlgorithmType::AStar,
        heuristic: HeuristicType::Manhattan,
        diagonal_allowed: false,
        weight_factor: 1.0,
    });

    let result = match config.algorithm {
        AlgorithmType::AStar => astar(&grid, &config),
        AlgorithmType::Dijkstra => dijkstra(&grid, &config),
    };

    serde_json::to_string(&result).unwrap_or_else(|_| "{}".to_string())
}

#[wasm_bindgen]
pub fn run_pathfinding_typed(
    cell_types: Uint8Array,
    weights: Float64Array,
    width: usize,
    height: usize,
    start_x: usize,
    start_y: usize,
    goal_x: usize,
    goal_y: usize,
    config_js: JsValue,
) -> JsValue {
    let config: RunConfig = from_value(config_js).unwrap_or(RunConfig {
        algorithm: AlgorithmType::AStar,
        heuristic: HeuristicType::Manhattan,
        diagonal_allowed: false,
        weight_factor: 1.0,
    });

    let cell_vec = cell_types.to_vec();
    let weight_vec = weights.to_vec();

    let grid = match grid_from_typed_arrays(
        &cell_vec,
        &weight_vec,
        width,
        height,
        (start_x.min(width.saturating_sub(1)), start_y.min(height.saturating_sub(1))),
        (goal_x.min(width.saturating_sub(1)), goal_y.min(height.saturating_sub(1))),
    ) {
        Some(grid) => grid,
        None => return JsValue::NULL,
    };

    let result = match config.algorithm {
        AlgorithmType::AStar => astar(&grid, &config),
        AlgorithmType::Dijkstra => dijkstra(&grid, &config),
    };

    to_value(&result).unwrap_or(JsValue::NULL)
}

#[wasm_bindgen]
pub fn run_pathfinding_typed_runtime(
    cell_types: Uint8Array,
    weights: Float64Array,
    width: usize,
    height: usize,
    start_x: usize,
    start_y: usize,
    goal_x: usize,
    goal_y: usize,
    config_js: JsValue,
) -> JsValue {
    let mut config: RunConfig = from_value(config_js).unwrap_or(RunConfig {
        algorithm: AlgorithmType::AStar,
        heuristic: HeuristicType::Manhattan,
        diagonal_allowed: false,
        weight_factor: 1.0,
    });

    if matches!(config.algorithm, AlgorithmType::Dijkstra) {
        config.weight_factor = 0.0;
    }

    let cell_vec = cell_types.to_vec();
    let weight_vec = weights.to_vec();
    let start = (start_x.min(width.saturating_sub(1)), start_y.min(height.saturating_sub(1)));
    let goal = (goal_x.min(width.saturating_sub(1)), goal_y.min(height.saturating_sub(1)));

    let stored = match StoredGrid::from_arrays(&cell_vec, &weight_vec, width, height, start, goal) {
        Some(stored) => stored,
        None => return JsValue::NULL,
    };

    let runtime = astar_timed_stored(&stored, &config);
    JsValue::from_f64(runtime)
}

#[wasm_bindgen]
pub fn init_grid_handle(
    cell_types: Uint8Array,
    weights: Float64Array,
    width: usize,
    height: usize,
    start_x: usize,
    start_y: usize,
    goal_x: usize,
    goal_y: usize,
) -> i32 {
    let cell_vec = cell_types.to_vec();
    let weight_vec = weights.to_vec();
    let start = (start_x.min(width.saturating_sub(1)), start_y.min(height.saturating_sub(1)));
    let goal = (goal_x.min(width.saturating_sub(1)), goal_y.min(height.saturating_sub(1)));

    let stored = match StoredGrid::from_arrays(&cell_vec, &weight_vec, width, height, start, goal) {
        Some(stored) => stored,
        None => return -1,
    };

    store_grid(stored) as i32
}

#[wasm_bindgen]
pub fn drop_grid_handle(handle: u32) -> bool {
    drop_grid(handle)
}

#[wasm_bindgen]
pub fn run_pathfinding_handle(handle: u32, config_js: JsValue) -> JsValue {
    let config: RunConfig = from_value(config_js).unwrap_or(RunConfig {
        algorithm: AlgorithmType::AStar,
        heuristic: HeuristicType::Manhattan,
        diagonal_allowed: false,
        weight_factor: 1.0,
    });

    let result = with_grid_handle(handle, move |stored| {
        let grid = stored.to_grid();
        match config.algorithm {
            AlgorithmType::AStar => astar(&grid, &config),
            AlgorithmType::Dijkstra => dijkstra(&grid, &config),
        }
    });

    match result {
        Some(run_result) => to_value(&run_result).unwrap_or(JsValue::NULL),
        None => JsValue::NULL,
    }
}

#[wasm_bindgen]
pub fn run_pathfinding_timed_handle(handle: u32, config_js: JsValue) -> f64 {
    let mut config: RunConfig = from_value(config_js).unwrap_or(RunConfig {
        algorithm: AlgorithmType::AStar,
        heuristic: HeuristicType::Manhattan,
        diagonal_allowed: false,
        weight_factor: 1.0,
    });

    if matches!(config.algorithm, AlgorithmType::Dijkstra) {
        config.weight_factor = 0.0;
    }

    with_grid_handle(handle, move |stored| astar_timed_stored(stored, &config)).unwrap_or(f64::NAN)
}

#[wasm_bindgen]
pub fn create_grid(width: usize, height: usize) -> String {
    let grid = Grid::new(width, height);
    serde_json::to_string(&grid).unwrap_or_else(|_| "{}".to_string())
}

#[wasm_bindgen(start)]
pub fn main() {
    // Optional: Setup console error panic hook for better debugging
}

