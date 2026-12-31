systems 2

/// Eight half-hours of order fulfilment, from picking through dispatch.
package warehouse;

/// The six settings of one recorded four-hour warehouse shift.
struct Shift {
    pickers: Int,
    packers: Int,
    dispatch_every: Int,
    inspectors: Int,
    replenishment: Int,
    loaders: Int,
}

/// The settings range from one to four and vary fastest on the last axis.
fn shiftIndex(s: Shift) -> Int {
    example shiftIndex(Shift {pickers: 1, packers: 1, dispatch_every: 1, inspectors: 1, replenishment: 1, loaders: 1}) == 0;
    example shiftIndex(Shift {pickers: 4, packers: 4, dispatch_every: 4, inspectors: 4, replenishment: 4, loaders: 4}) == 4095;

    (s.pickers - 1) * 1024 + (s.packers - 1) * 256 + (s.dispatch_every - 1) * 64
        + (s.inspectors - 1) * 16 + (s.replenishment - 1) * 4 + s.loaders - 1
}

/// Check the coordinate before accepting its row or following a probe to it.
fn validShift(s: Shift, index: Int) -> Bool {
    example validShift(Shift {pickers: 1, packers: 1, dispatch_every: 1, inspectors: 1, replenishment: 1, loaders: 2}, 1);
    example !validShift(Shift {pickers: 1, packers: 1, dispatch_every: 1, inspectors: 1, replenishment: 1, loaders: 2}, 2);
    example !validShift(Shift {pickers: 1, packers: 1, dispatch_every: 1, inspectors: 1, replenishment: 1, loaders: 5}, 4);

    s.pickers >= 1 && s.pickers <= 4 && s.packers >= 1 && s.packers <= 4
        && s.dispatch_every >= 1 && s.dispatch_every <= 4 && s.inspectors >= 1 && s.inspectors <= 4
        && s.replenishment >= 1 && s.replenishment <= 4 && s.loaders >= 1 && s.loaders <= 4
        && shiftIndex(s) == index
}

/// Distance on one axis.
fn distance(a: Int, b: Int) -> Int {
    example distance(4, 1) == 3;
    example distance(1, 4) == 3;
    example distance(2, 2) == 0;

    if a >= b { a - b } else { b - a }
}

/// An expansion must change exactly one setting by one unit.
fn neighbors(a: Shift, b: Shift) -> Bool {
    example neighbors(
        Shift {pickers: 1, packers: 1, dispatch_every: 1, inspectors: 1, replenishment: 1, loaders: 1},
        Shift {pickers: 1, packers: 1, dispatch_every: 1, inspectors: 1, replenishment: 1, loaders: 2}
    );
    example !neighbors(
        Shift {pickers: 1, packers: 1, dispatch_every: 1, inspectors: 1, replenishment: 1, loaders: 1},
        Shift {pickers: 4, packers: 4, dispatch_every: 4, inspectors: 4, replenishment: 4, loaders: 4}
    );

    distance(a.pickers, b.pickers) + distance(a.packers, b.packers)
        + distance(a.dispatch_every, b.dispatch_every) + distance(a.inspectors, b.inspectors)
        + distance(a.replenishment, b.replenishment) + distance(a.loaders, b.loaders) == 1
}

/// Per half hour, add staff, carts and the charge for a departing truck.
fn shiftCost(s: Shift, departed: Int) -> Int {
    example shiftCost(Shift {pickers: 1, packers: 1, dispatch_every: 1, inspectors: 1, replenishment: 1, loaders: 1}, 0) == 13;
    example shiftCost(Shift {pickers: 1, packers: 1, dispatch_every: 1, inspectors: 1, replenishment: 1, loaders: 1}, 1) == 27;

    let dispatch = if departed > 0 { 14 } else { 0 };
    3 * (s.pickers + s.packers + s.inspectors) + 2 * (s.replenishment + s.loaders) + dispatch
}

/// The same arrivals drive both recorded traces.
fn arrivals() -> List<Int> {
    example arrivals() == [10, 18, 26, 18, 10, 6, 0, 0];

    [10, 18, 26, 18, 10, 6, 0, 0]
}

/// The queues and counts that appear in the step-by-step player.
struct Snapshot {
    period: Int,
    arrived: Int,
    shipped: Int,
    backlog: Int,
    stock: Int,
    unpicked: Int,
    inspection_queue: Int,
    rework_queue: Int,
    packing_queue: Int,
    dock_queue: Int,
    loaded: Int,
}

/// The repair rate depends on the number of labels checked since opening.
struct Progress {
    frame: Snapshot,
    inspected: Int,
    waiting: Int,
    cost: Int,
}

/// The first orders arrive after the shift starts.
fn opening() -> Progress {
    example opening().frame.period == 0;

    Progress {
        frame: Snapshot {
            period: 0, arrived: 0, shipped: 0, backlog: 0, stock: 0,
            unpicked: 0, inspection_queue: 0, rework_queue: 0,
            packing_queue: 0, dock_queue: 0, loaded: 0
        },
        inspected: 0, waiting: 0, cost: 0
    }
}

/// A station cannot handle more orders than are ready for it.
fn take(available: Int, capacity: Int) -> Int {
    example take(4, 3) == 3;
    example take(0, 3) == 0;

    if available < capacity { available } else { capacity }
}

/// Pick and inspect in parallel. Each seventh first-pass label needs repair.
/// The bench repairs at most two labels before checking fresh orders.
fn advance(s: Shift, progress: Progress, incoming: Int) -> Progress {
    example advance(Shift {pickers: 1, packers: 1, dispatch_every: 1, inspectors: 1, replenishment: 1, loaders: 1}, opening(), 10).frame.unpicked == 5;

    let old = progress.frame;
    let period = old.period + 1;
    let kits = take(old.stock + 5 * s.replenishment, 24);
    let orders = old.unpicked + incoming;
    let picked = take(take(orders, kits), 5 * s.pickers);
    let repaired = take(old.rework_queue, take(2, 4 * s.inspectors));
    let checked = take(old.inspection_queue, 4 * s.inspectors - repaired);
    let inspected = progress.inspected + checked;
    let failed = idiv(inspected, 7) - idiv(progress.inspected, 7);
    let cleared = repaired + checked - failed;
    let sealed = take(old.packing_queue, 4 * s.packers);
    let ready = old.dock_queue + sealed;
    let loading = take(ready, 5 * s.loaders);
    let truck = old.loaded + loading;
    let departed = if s.dispatch_every > 0 && mod(period, s.dispatch_every) == 0 { truck } else { 0 };
    let arrived = old.arrived + incoming;
    let shipped = old.shipped + departed;
    let frame = Snapshot {
        period: period, arrived: arrived, shipped: shipped, backlog: arrived - shipped,
        stock: kits - picked, unpicked: orders - picked,
        inspection_queue: old.inspection_queue + picked - checked,
        rework_queue: old.rework_queue - repaired + failed,
        packing_queue: old.packing_queue + cleared - sealed,
        dock_queue: ready - loading, loaded: truck - departed
    };
    Progress {
        frame: frame, inspected: inspected, waiting: progress.waiting + frame.backlog,
        cost: progress.cost + shiftCost(s, departed)
    }
}

/// An order left in any queue at closing counts toward the backlog.
struct ShiftRun {
    frames: List<Snapshot>,
    shipped: Int,
    backlog: Int,
    waiting: Int,
    cost: Int,
    score: Int,
}

/// Every alternative gets the same arrivals and pays the same unit costs.
fn simulate(s: Shift) -> ShiftRun {
    example simulate(Shift {pickers: 1, packers: 1, dispatch_every: 1, inspectors: 1, replenishment: 1, loaders: 1}).score == -203;
    example simulate(Shift {pickers: 3, packers: 4, dispatch_every: 2, inspectors: 4, replenishment: 3, loaders: 3}).score == 895;

    let arrivals_by_time = arrivals();
    let progress = opening();
    let frames: List<Snapshot> = [];
    for i in 0..8 {
        progress = advance(s, progress, arrivals_by_time[i] ?? 0);
        frames = push(frames, progress.frame);
    }
    let final = progress.frame;
    ShiftRun {
        frames: frames, shipped: final.shipped, backlog: final.backlog,
        waiting: progress.waiting, cost: progress.cost,
        score: 20 * final.shipped - progress.waiting - progress.cost
    }
}

/// Reconstruct the six coordinates from one position in the product.
fn candidate(i: Int) -> Shift {
    example shiftIndex(candidate(0)) == 0;
    example shiftIndex(candidate(2938)) == 2938;
    example shiftIndex(candidate(4095)) == 4095;

    Shift {
        pickers: 1 + idiv(i, 1024), packers: 1 + mod(idiv(i, 256), 4),
        dispatch_every: 1 + mod(idiv(i, 64), 4), inspectors: 1 + mod(idiv(i, 16), 4),
        replenishment: 1 + mod(idiv(i, 4), 4), loaders: 1 + mod(i, 4)
    }
}

/// One legal mutation moves a single axis, with smaller indices tried first.
fn mutations(i: Int) -> List<Int> {
    example mutations(0) == [1, 4, 16, 64, 256, 1024];
    example mutations(4095) == [3071, 3839, 4031, 4079, 4091, 4094];

    let axes = [1024, 256, 64, 16, 4, 1];
    let steps: List<Int> = [];
    for k in 0..6 {
        let stride = axes[k] ?? 1;
        if mod(idiv(i, stride), 4) > 0 { steps = push(steps, i - stride); }
    }
    for k in 0..6 {
        let stride = axes[5 - k] ?? 1;
        if mod(idiv(i, stride), 4) < 3 { steps = push(steps, i + stride); }
    }
    steps
}

/// The 4,096 different row indices break ties without ever overriding a point of utility.
fn rank(score: Int, index: Int) -> Int {
    example rank(40, 2) > rank(40, 8);
    example rank(41, 4095) > rank(40, 0);

    4096 * score - index
}
