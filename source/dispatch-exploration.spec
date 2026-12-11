/// Best-first exploration of measured configurations of the dispatch warehouse.
package website-exploration;
layer world;

/// The settings and measured KPIs from one native order surge.
struct WarehouseRow {
    pickers: Int, packers: Int, dispatch_every: Int, inspectors: Int, replenishment: Int, loaders: Int,
    shipped: Int, backlog: Int, waiting: Int, cost: Int, score: Int,
}

/// Closing inventory of the warehouse's linked stations.
struct WarehouseFrame {
    period: Int, arrived: Int, shipped: Int, backlog: Int, stock: Int,
    unpicked: Int, inspection_queue: Int, rework_queue: Int, packing_queue: Int, dock_queue: Int, loaded: Int,
}

/// Measured parent and the newly simulated neighbors discovered in a round.
struct Probe { parent: Int, tested: List<Int> }

/// The full experiment, with each candidate and its measurements stored once.
struct WarehouseRun {
    rows: List<WarehouseRow>,
    baseline: Int,
    winner: Int,
    baseline_trace: List<WarehouseFrame>,
    winner_trace: List<WarehouseFrame>,
    probes: List<Probe>,
}

/// The server-rendered figure needs only the reference and the two traces.
struct WarehouseSummary {
    count: Int,
    baseline_row: WarehouseRow,
    baseline_trace: List<WarehouseFrame>,
    winner_trace: List<WarehouseFrame>,
}

/// Coordinate axes use sorted choices from the warehouse objective, in this order.
fn shift_axes() -> List<String> {
    ["pickers", "packers", "dispatch_every", "inspectors", "replenishment", "loaders"]
}

/// An index in the Cartesian product varies fastest along its last axis.
struct Axis { width: Int, stride: Int }

/// Move to an immediate predecessor or successor without wrapping at an axis boundary.
fn axis_steps(index: Int, axis: Axis) -> List<Int> {
    let coordinate = mod(floor(index / axis.stride), axis.width);
    (if coordinate > 0 { [index - axis.stride] } else { [] })
        + (if coordinate + 1 < axis.width { [index + axis.stride] } else { [] })
}

/// All one-setting mutations of a configuration, in stable coordinate order.
fn shift_neighbors(index: Int, axes: List<Axis>) -> List<Int> {
    sorted(flatten(map(axes, |a| axis_steps(index, a))))
}

examples shift_neighbors {
    case(0, [{width: 2, stride: 3}, {width: 3, stride: 1}]) => [1, 3];
    case(2, [{width: 2, stride: 3}, {width: 3, stride: 1}]) => [1, 5];
}

/// Score from a measured shift with at least one untested neighbor.
struct Observation { index: Int, score: Int }

/// Expand the highest-scoring reachable shift. Equal scores prefer the smaller coordinate index.
fn best_measured(frontier: List<Observation>) -> Int {
    let high = max(map(frontier, |o| o.score));
    min(map(filter(frontier, |o| o.score == high), |o| o.index))
}

examples best_measured {
    case([{index: 8, score: 40}, {index: 2, score: 40}, {index: 4, score: 39}]) => 2;
}

/// Exploration of measured alternatives within a bounded configuration space.
domain configuration-search;

/// The capture driver supplies a fresh native warehouse result for every proposed mutation.
#[domain(configuration-search)]
system Planner {
    params {
        axes: List<Axis> = [];
        size: Int = 0;
        frontier: List<Observation> = [];
    }
    state {
        names: List<String> = [];
        graph: List<List<Int>> = [];
        parent: Int = 0;
    }
    /// Expose the order used to encode the search indices.
    operation read-axes() { update { names: shift_axes() } }
    /// Prepare the mutation graph once, before any candidate has been scored.
    operation build-graph() {
        require params.size > 0 && len(params.axes) == len(shift_axes()) else invalid-grid;
        update { graph: map(range(params.size), |i| shift_neighbors(i, params.axes)) }
    }
    /// Select using only scores of shifts that have been measured and can still expand.
    operation choose-parent() {
        require len(params.frontier) > 0 else exhausted;
        update { parent: best_measured(params.frontier) }
    }
    /// Name the axes before reading their domains from the compiled objective.
    scenario axes { step read-axes(); expect { len(state.names) == 6; } }
    /// Resolve all allowed mutations without evaluating a single score.
    scenario topology { step build-graph(); expect { len(state.graph) == params.size; } }
    /// An actual observed score decides which neighborhood to simulate next.
    scenario propose { step choose-parent(); expect { state.parent >= 0; } }
}

/// Each round may expand only a previously measured parent, through legal one-setting mutations.
fn legal_probe(rows: List<WarehouseRow>, births: Map<Int>, round: Int, p: Probe) -> Bool {
    p.parent >= 0 && p.parent < len(rows) && births[str(p.parent)] <= round
        && len(p.tested) > 0 && p.tested == sorted(p.tested)
        && all(p.tested, |i| i >= 0 && i < len(rows)
            && sum(map(shift_axes(), |name| abs(rows[i][name] - rows[p.parent][name]))) == 1)
}

/// Index discovery rounds once, keeping the replay linear in the recorded mutations.
fn legal_probes(run: WarehouseRun) -> Bool {
    let count = len(run.probes);
    let births = flatten(map(range(count), |r| map(run.probes[r].tested, |i| {index: i, round: r + 1})));
    let discovered = put({}, [str(run.baseline)] + map(births, |b| str(b.index)), [0] + map(births, |b| b.round));
    all(range(count), |r| legal_probe(run.rows, discovered, r, run.probes[r]))
}

/// Verify every candidate was reached exactly once and compare to the independent objective.
#[domain(configuration-search)]
system Search {
    params {
        run: WarehouseRun = {rows: [], baseline: 0, winner: 0, baseline_trace: [], winner_trace: [], probes: []};
    }
    state { traversal: List<Int> = []; }
    /// A replay records the seed and newly measured indices, without copying prefixes of the search.
    operation replay-order() {
        require len(params.run.rows) > 0 else no-candidates;
        update { traversal: [params.run.baseline] + flatten(map(params.run.probes, |p| p.tested)) }
    }
    /// Complete coverage and maximum score for the precise set of measured shifts.
    scenario replay {
        step replay-order();
        expect {
            sorted(state.traversal) == range(len(params.run.rows));
            legal_probes(params.run);
            params.run.rows[params.run.winner].score == max(map(params.run.rows, |r| r.score));
        }
    }
}
