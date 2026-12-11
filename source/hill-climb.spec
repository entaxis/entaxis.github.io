/// A warehouse with a bounded pick face, inspection and rework, packing, a loading dock and scheduled trucks.
package dispatch-search;
layer world;

/// Warehouse operations between customer arrival and truck departure.
domain fulfillment;

/// Order kits on the pick face and orders waiting for a kit and picker.
struct PickFace {
    stock: Int,
    unpicked: Int,
}

/// Orders awaiting inspection or label repair, and cumulative first-pass inspections.
struct InspectionBench {
    pending: Int,
    rework: Int,
    checked: Int,
}

/// Packed orders waiting at the dock and loaded orders waiting for departure.
struct ShippingDock {
    pending: Int,
    loaded: Int,
}

/// Inventory and the batch transferred to inspection this period.
struct PickReceipt { face: PickFace, to_inspection: Int }

/// Inspection queues and the cleared orders released to packing.
struct InspectionReceipt { bench: InspectionBench, cleared: Int }

/// Packing queue and newly sealed parcels released to the dock.
struct PackReceipt { pending: Int, sealed: Int }

/// Dock inventory and orders on the truck that left this period.
struct DispatchReceipt { dock: ShippingDock, departed: Int }

/// The exact order queues, pick-face inventory and cumulative orders at the end of one half-hour.
struct PeriodClose {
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

/// Synthetic order arrivals during a four-hour shift. The last hour admits no new orders.
fn order_arrivals() -> List<Int> {
    [10, 18, 26, 18, 10, 6, 0, 0]
}

/// Each replenishment cart brings up to five kits. The shared pick face holds twenty-four.
fn replenish(stock: Int, carts: Int) -> Int { min(24, stock + 5 * carts) }

/// A picker handles up to five orders a period. Each picked order consumes one kit.
fn pick_orders(face: PickFace, incoming: Int, pickers: Int, carts: Int) -> PickReceipt {
    let kits = replenish(face.stock, carts);
    let orders = face.unpicked + incoming;
    let picked = min(kits, min(orders, 5 * pickers));
    {face: {stock: kits - picked, unpicked: orders - picked}, to_inspection: picked}
}

/// Each inspector handles four checks. The two-place repair bench has first call on inspectors.
/// Every seventh first-pass label needs repair. Today's picks join the queue for the next period.
fn inspect_orders(bench: InspectionBench, new_picks: Int, inspectors: Int) -> InspectionReceipt {
    let repaired = min(bench.rework, min(2, 4 * inspectors));
    let checked = min(bench.pending, 4 * inspectors - repaired);
    let failed = floor((bench.checked + checked) / 7) - floor(bench.checked / 7);
    {bench: {pending: bench.pending + new_picks - checked, rework: bench.rework - repaired + failed,
             checked: bench.checked + checked}, cleared: repaired + checked - failed}
}

/// Each packer seals up to four previously cleared orders. New clearances wait until the next period.
fn pack_orders(pending: Int, cleared: Int, packers: Int) -> PackReceipt {
    let sealed = min(pending, 4 * packers);
    {pending: pending + cleared - sealed, sealed: sealed}
}

/// Each loading team moves five parcels onto the waiting truck. Loaded orders leave on scheduled departures.
fn dispatch_orders(dock: ShippingDock, sealed: Int, loaders: Int, due: Bool) -> DispatchReceipt {
    let ready = dock.pending + sealed;
    let loaded = min(ready, 5 * loaders);
    let on_truck = dock.loaded + loaded;
    let departed = if due { on_truck } else { 0 };
    {dock: {pending: ready - loaded, loaded: on_truck - departed}, departed: departed}
}

/// Units committed per half-hour, with a fixed dispatch charge for a truck carrying at least one parcel.
fn shift_cost(pickers: Int, packers: Int, inspectors: Int, carts: Int, loaders: Int, departed: Int) -> Int {
    3 * (pickers + packers + inspectors) + 2 * (carts + loaders) + (if departed > 0 { 14 } else { 0 })
}

/// Exercise every handoff on the same arrival stream while staffing and transport settings vary.
#[domain(fulfillment)]
system Warehouse {
    params {
        /// Picking crew.
        #[source(tuned)]
        pickers: Int = 1;
        /// Packing crew.
        #[source(tuned)]
        packers: Int = 1;
        /// Half-hours between scheduled truck departures.
        #[source(tuned)]
        dispatch_every: Int = 1;
        /// Label inspectors shared with the repair bench.
        #[source(tuned)]
        inspectors: Int = 1;
        /// Replenishment carts assigned to the pick face.
        #[source(tuned)]
        replenishment: Int = 1;
        /// Teams loading the outbound truck.
        #[source(tuned)]
        loaders: Int = 1;
    }

    state {
        period: Int = 0;
        arrived: Int = 0;
        face: PickFace = {stock: 0, unpicked: 0};
        bench: InspectionBench = {pending: 0, rework: 0, checked: 0};
        packing: Int = 0;
        dock: ShippingDock = {pending: 0, loaded: 0};
        shipped: Int = 0;
        waiting: Int = 0;
        cost: Int = 0;
    }

    invariant params.pickers > 0 && params.packers > 0 && params.dispatch_every > 0;
    invariant params.inspectors > 0 && params.replenishment > 0 && params.loaders > 0;
    invariant state.face.stock >= 0 && state.face.stock <= 24 && state.face.unpicked >= 0;
    invariant state.bench.pending >= 0 && state.bench.rework >= 0 && state.packing >= 0;
    invariant state.dock.pending >= 0 && state.dock.loaded >= 0;
    invariant state.arrived == state.face.unpicked + state.bench.pending + state.bench.rework
        + state.packing + state.dock.pending + state.dock.loaded + state.shipped;

    /// Orders that have left on a truck.
    #[aggregate(last), better(higher)]
    measure shipped = state.shipped;

    /// Orders in any queue or on an undeparted truck at cutoff.
    #[aggregate(last), better(lower)]
    measure backlog = state.arrived - state.shipped;

    /// One waiting order-period accrues per unshipped order at each close.
    #[aggregate(last), better(lower)]
    measure waiting = state.waiting;

    /// Staffing, cart assignments and loaded departures in model credits.
    #[aggregate(last), better(lower)]
    measure cost = state.cost;

    /// Each shipment earns twenty credits. A waiting order-period costs one credit.
    #[aggregate(last), better(higher)]
    measure score = 20 * state.shipped - state.waiting - state.cost;

    /// Run one half-hour and issue the receipt used by the trace viewer.
    #[results(["PeriodClose"])]
    operation advance() {
        require state.period < len(order_arrivals()) else shift-closed;
        let period = state.period + 1;
        let incoming = order_arrivals()[state.period];
        let pick = pick_orders(state.face, incoming, params.pickers, params.replenishment);
        let inspect = inspect_orders(state.bench, pick.to_inspection, params.inspectors);
        let pack = pack_orders(state.packing, inspect.cleared, params.packers);
        let dispatch = dispatch_orders(state.dock, pack.sealed, params.loaders, mod(period, params.dispatch_every) == 0);
        let arrived = state.arrived + incoming;
        let shipped = state.shipped + dispatch.departed;
        let backlog = arrived - shipped;
        returns {
            period: period, arrived: arrived, shipped: shipped, backlog: backlog,
            stock: pick.face.stock, unpicked: pick.face.unpicked, inspection_queue: inspect.bench.pending,
            rework_queue: inspect.bench.rework, packing_queue: pack.pending,
            dock_queue: dispatch.dock.pending, loaded: dispatch.dock.loaded,
        };
        update {
            period: period, arrived: arrived, face: pick.face, bench: inspect.bench, packing: pack.pending,
            dock: dispatch.dock, shipped: shipped, waiting: state.waiting + backlog,
            cost: state.cost + shift_cost(params.pickers, params.packers, params.inspectors,
                                         params.replenishment, params.loaders, dispatch.departed),
        }
    }

    /// Every candidate faces all eighty-eight orders and exactly eight period closes.
    scenario order-surge {
        step advance() * 8;
        expect {
            state.period == 8 && state.arrived == 88;
            measures.shipped + measures.backlog == 88;
        }
    }

    /// The seventh first-pass label enters repair while the first truck leaves with four orders.
    scenario first-exception {
        step advance() * 3;
        expect {
            state.bench.checked == 8 && state.bench.rework == 1;
            state.packing == 3 && measures.shipped == 4;
            measures.waiting == 88 && measures.cost == 53;
        }
    }

    /// Freight waits on the loaded truck until the fourth-period departure.
    scenario hold-for-truck {
        given { params: {dispatch_every: 4} }
        step advance() * 3;
        expect { state.dock.loaded == 4 && state.shipped == 0; }
    }

    /// The repair bench clears the first exception and the scheduled truck empties the dock.
    scenario release-truck {
        given { params: {dispatch_every: 4} }
        step advance() * 4;
        expect { state.bench.rework == 0 && state.dock.loaded == 0 && state.shipped == 7; }
    }

    /// Recovery carts cannot overfill the pick face even when production slows downstream.
    scenario bounded-face {
        given { params: {replenishment: 4} }
        step advance() * 2;
        expect { state.face.stock == 19 && state.face.unpicked == 18; }
    }

    /// The cutoff closes every station and accounts for the sixty-seven orders still in the building.
    scenario cutoff {
        step advance() * 8;
        step advance() refused(shift-closed);
        expect {
            measures.shipped == 21 && measures.backlog == 67;
            measures.waiting == 435 && measures.cost == 188 && measures.score == -203;
        }
    }

    /// Compare all six four-level staffing, handling and transport settings under the same shift.
    objective best-shift {
        scenario: "order-surge";
        explore: true;
        maximize: measures.score;
        vary: {pickers: [1, 2, 3, 4], packers: [1, 2, 3, 4], dispatch_every: [1, 2, 3, 4],
               inspectors: [1, 2, 3, 4], replenishment: [1, 2, 3, 4], loaders: [1, 2, 3, 4]};
    }

    explore {
        depth: 8;
        inputs: {advance: {}};
    }
}
