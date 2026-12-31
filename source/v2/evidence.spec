systems 2

/// The landing page replays these models before it publishes their numbers.
package website_v2;

/// A waiting order costs one point. A shipped order earns twenty.
fn warehouseScore(shipped: Int, waiting: Int, cost: Int) -> Int {
    example warehouseScore(21, 435, 188) == -203;
    example warehouseScore(79, 283, 402) == 895;

    20 * shipped - waiting - cost
}

/// A single order ID may be delivered repeatedly.
fn inboxClaimValid(requests: Int, retries: Int, orders: Int) -> Bool {
    example inboxClaimValid(20, 19, 1);
    example !inboxClaimValid(20, 18, 2);
    example !inboxClaimValid(20, 0, 1);

    orders == 1 && requests > 1 && retries == requests - orders
}

/// Counts refer to one recorded catalog snapshot.
fn censusValid(packages: Int, systems_count: Int, scenarios: Int) -> Bool {
    example censusValid(661, 3806, 6466);
    example !censusValid(661, 660, 6466);

    packages > 0 && systems_count >= packages && scenarios >= systems_count
}

/// A coverage claim needs both a nonzero measurement and its denominator.
fn coverageValid(proven: Int, cells: Int) -> Bool {
    example coverageValid(75, 156);
    example !coverageValid(0, 0);
    example !coverageValid(8, 7);

    proven > 0 && proven <= cells
}

/// Compare the two recorded plans, including the cost of the extra shipments.
fn warehouseImproved(baseline: Int, candidate: Int) -> Bool {
    example warehouseImproved(-203, 895);
    example !warehouseImproved(895, 895);

    candidate > baseline
}

/// A refusal leaves the remaining inventory unchanged.
fn available(copies: Int, on_loan: Int) -> Int {
    example available(3, 2) == 1;
    example available(3, 3) == 0;

    copies - on_loan
}

/// The four requests displayed in the overview.
system LibraryShelf {
    state {
        copies: Int = 3;
        on_loan: Int = 0;
    }

    invariant state.copies == 3;
    invariant state.on_loan >= 0 && state.on_loan <= state.copies;

    /// A fourth request cannot lend a book that is already out.
    operation lend() {
        require state.on_loan < state.copies else none-left;
        update { on_loan: state.on_loan + 1 };
    }
}

/// A plan only replaces the baseline when it maintains throughput.
system DispatchWarehouse {
    state {
        shifts: Int = 0;
        shipped: Int = 21;
        waiting: Int = 435;
        cost: Int = 188;
    }

    invariant state.shipped >= 21 && state.waiting >= 0 && state.cost >= 0 && state.shifts >= 0;

    /// Apply the measured outcome from a batch of simulated shifts.
    operation applyPlan(new_shipped: Int, new_waiting: Int, new_cost: Int, tested_shifts: Int) {
        require input.new_shipped >= state.shipped else worse-throughput;
        require input.new_waiting >= 0 && input.new_cost >= 0 && input.tested_shifts > 0 else invalid-plan;
        require input.tested_shifts <= 9223372036854775807 - state.shifts else too-many-shifts;
        require input.new_shipped <= 461168601842738790 else score-overflow;
        require input.new_waiting <= 9223372036854775807 - input.new_cost else score-overflow;
        update {
            shipped: input.new_shipped,
            waiting: input.new_waiting,
            cost: input.new_cost,
            shifts: state.shifts + input.tested_shifts,
        };
    }
}

/// Validate the replayed inbox and the recorded warehouse improvement together.
system LandingEvidence {
    state {
        ready: Bool = false;
        requests: Int = 0;
        retries: Int = 0;
    }

    invariant !state.ready || (state.requests > 1 && state.retries == state.requests - 1);

    /// Reject inconsistent retries even if the total number of requests is correct.
    operation confirm(requests: Int, retries: Int, orders: Int, baseline: Int, candidate: Int) {
        require input.orders == 1 && input.requests > 1 else invalid-orders;
        require input.retries == input.requests - 1 else inconsistent-orders;
        require warehouseImproved(input.baseline, input.candidate) else no-improvement;
        update { ready: true, requests: input.requests, retries: input.retries };
    }
}

/// A restart retains the identity of the order and all counters.
system OrderInbox {
    state {
        orders: Int = 0;
        requests: Int = 0;
        retries: Int = 0;
        has_order: Bool = false;
    }

    invariant state.orders >= 0 && state.orders <= 1;
    invariant state.has_order == (state.orders == 1);
    invariant state.retries >= 0 && state.retries <= state.requests;
    invariant state.requests == state.orders + state.retries;

    /// The same ID counts as a retry after the first write.
    operation receive() {
        require state.requests < 9223372036854775807 else inbox-full;
        update {
            requests: state.requests + 1,
            orders: if !state.has_order { state.orders + 1 } else { state.orders },
            retries: if state.has_order { state.retries + 1 } else { state.retries },
            has_order: true,
        };
    }

    /// Reopen the same store between two deliveries.
    operation restart() {
        update { has_order: state.has_order };
    }
}

/// Two-zone failover competes for a fixed budget.
system TwoZoneResilience {
    state {
        budget: Int = 100;
        spent: Int = 40;
        zones: Int = 1;
        replicated: Bool = false;
        downtime_mins: Int = 45;
    }

    invariant state.budget == 100;
    invariant state.spent >= 0 && state.spent <= state.budget;
    invariant state.downtime_mins >= 0;
    invariant state.replicated == (state.zones == 2);

    /// Only accept a real improvement that still fits.
    operation enableFailover(cost: Int, new_downtime: Int) {
        require input.cost >= 0 && input.cost <= state.budget - state.spent else over-budget;
        require input.new_downtime >= 0 && input.new_downtime < state.downtime_mins else no-improvement;
        update {
            spent: state.spent + input.cost,
            zones: 2,
            replicated: true,
            downtime_mins: input.new_downtime,
        };
    }
}

/// One recorded sequence from the evolving world.
system LivingWorld {
    state {
        generation: Int = 0;
        population: Int = 12;
        best_fitness: Int = 10;
    }

    invariant state.generation >= 0;
    invariant state.population > 0 && state.best_fitness >= 10;

    /// Reject extinction or a decline in the best fitness.
    operation evolve(next_population: Int, delta_fitness: Int) {
        require input.next_population > 0 else extinct;
        require input.delta_fitness >= 0 else fitness-regressed;
        require input.delta_fitness <= 9223372036854775807 - state.best_fitness else fitness-overflow;
        require state.generation < 9223372036854775807 else generation-limit;
        update {
            generation: state.generation + 1,
            population: input.next_population,
            best_fitness: state.best_fitness + input.delta_fitness,
        };
    }
}
