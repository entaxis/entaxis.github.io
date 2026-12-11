/// Availability of a two-zone request service during a repeatable failure drill.
package availability-drill;
layer world;

/// Redundant request serving, durable writes and restoration after a zone failure.
domain resilience;

/// Primary and warm application workers, cross-zone lanes, edge cache and failover controls.
struct Deployment {
    primary: Int,
    standby: Int,
    lanes: Int,
    cache: Int,
    detection: Int,
    defer_jobs: Bool,
}

/// Each segment has constant demand and dependency capacity, measured in requests per minute.
struct Window {
    name: String,
    minutes: Int,
    demand: Int,
    app: Int,
    writer: Int,
    cached: Int,
}

/// Portion of the fixed drill spent below 95% successful requests, broken down by incident.
struct Reading {
    config: Deployment,
    cost: Int,
    downtime: Int,
    lost: Int,
    by_incident: List<Int>,
}

/// Reserve faster health probes and spare job capacity in the same budget as physical capacity.
fn credits(c: Deployment) -> Int {
    2 * c.primary + 3 * c.standby + 2 * c.lanes + c.cache + (4 - c.detection)
        + (if c.defer_jobs { 2 } else { 0 })
}

/// The surviving replica needs the witness and must catch up before accepting database traffic.
/// Fast checks can also divert traffic during a two-minute monitoring fault.
fn windows(c: Deployment) -> List<Window> {
    let active = c.primary * 32;
    let warm = c.standby * 24;
    let hits = c.cache * 8;
    let diversion = max(0, 2 - c.detection);
    let election = c.detection + (4 - c.lanes);
    let recovery = if c.defer_jobs { 112 } else { 68 };
    [
        {name: "Steady traffic", minutes: 6, demand: 64, app: active, writer: 110, cached: hits},
        {
            name: "Probe fault",
            minutes: 2 - diversion,
            demand: 72,
            app: active,
            writer: 110,
            cached: hits,
        },
        {name: "Probe fault", minutes: diversion, demand: 72, app: warm, writer: 36, cached: hits},
        {
            name: "Traffic surge",
            minutes: 7,
            demand: 110,
            app: active + floor(warm / 2),
            writer: 100,
            cached: hits,
        },
        {
            name: "Primary zone lost",
            minutes: election,
            demand: 80,
            app: 0,
            writer: 0,
            cached: hits,
        },
        {
            name: "Primary zone lost",
            minutes: 12 - election,
            demand: 80,
            app: warm,
            writer: 52 + c.lanes * 9,
            cached: hits,
        },
        {
            name: "Link degraded",
            minutes: 7,
            demand: 80,
            app: warm,
            writer: 20 + c.lanes * 12,
            cached: hits,
        },
        {
            name: "Replica catch-up",
            minutes: 6,
            demand: 94,
            app: active + floor(warm / 2),
            writer: min(recovery, 44 + c.lanes * 14),
            cached: hits,
        },
        {name: "Cache cold", minutes: 4, demand: 82, app: active, writer: recovery, cached: 0},
        {name: "Traffic restored", minutes: 4, demand: 64, app: active, writer: 110, cached: hits},
    ]
}

/// Only cacheable reads bypass the application and the database. A missed deadline is lost.
fn missed(w: Window) -> Int {
    let cached = min(floor(w.demand / 2), w.cached);
    w.demand - min(w.demand, cached + min(w.app, w.writer))
}

/// Count a minute below the availability target when strictly more than 5% of requests miss.
fn unavailable(w: Window) -> Int {
    if 20 * missed(w) > w.demand { w.minutes } else { 0 }
}

examples unavailable {
    case({name: "threshold", minutes: 3, demand: 100, app: 95, writer: 100, cached: 0}) => 0;
    case({name: "below", minutes: 3, demand: 100, app: 94, writer: 100, cached: 0}) => 3;
}

/// Measure exactly the same 48 minutes and offered traffic for each deployment.
fn measure_deployment(c: Deployment) -> Reading {
    let trace = windows(c);
    let down = map(trace, |w| unavailable(w));
    {
        config: c,
        cost: credits(c),
        downtime: sum(down),
        lost: sum(map(trace, |w| missed(w) * w.minutes)),
        by_incident: [
            down[0],
            down[1] + down[2],
            down[3],
            down[4] + down[5],
            down[6],
            down[7],
            down[8],
            down[9],
        ],
    }
}

/// Reflected mixed-radix coordinates move a single knob between consecutive candidates.
fn coordinate(i: Int, stride: Int, width: Int) -> Int {
    let digit = mod(floor(i / stride), width);
    if mod(floor(i / (stride * width)), 2) == 0 { digit } else { width - 1 - digit }
}

/// Start with two primary workers, one standby, one lane, an empty cache and slow detection.
fn candidate(i: Int) -> Deployment {
    {
        primary: 2 + coordinate(i, 512, 4),
        standby: 1 + coordinate(i, 128, 4),
        lanes: 1 + coordinate(i, 32, 4),
        cache: coordinate(i, 8, 4),
        detection: 4 - coordinate(i, 2, 4),
        defer_jobs: coordinate(i, 1, 2) == 1,
    }
}

/// Operate one deployment through the same drill and optimize its KPIs at a fixed budget.
#[domain(resilience)]
system RequestService {
    params {
        primary: Int = 2;
        standby: Int = 1;
        lanes: Int = 1;
        cache: Int = 0;
        detection: Int = 4;
        defer_jobs: Bool = false;
        budget: Int = 22;
    }

    state {
        unavailable_minutes: Int = 0;
        missed_requests: Int = 0;
        credits_used: Int = 0;
    }

    /// Minutes with fewer than 95% of requests served.
    #[aggregate(last), better(lower)]
    measure downtime = state.unavailable_minutes;

    /// Requests that missed their deadline during the drill.
    #[aggregate(last), better(lower)]
    measure lost = state.missed_requests;

    /// Reserve capacity and health monitoring credits charged to the deployment.
    #[aggregate(last), better(lower)]
    measure cost = state.credits_used;

    /// Minimize downtime first, then losses, then cost. The drill offers fewer than 5,000 requests
    /// and costs fewer than 100 credits, so a lower-priority KPI cannot overwhelm another.
    measure loss = (if state.credits_used > params.budget { 100000000 } else { 0 })
            + state.unavailable_minutes * 500000
            + state.missed_requests * 100
            + state.credits_used;

    /// Apply the incident schedule once and record the service KPIs.
    operation replay() {
        let r = measure_deployment(
            {
                primary: params.primary,
                standby: params.standby,
                lanes: params.lanes,
                cache: params.cache,
                detection: params.detection,
                defer_jobs: params.defer_jobs,
            },
        );
        update {
            unavailable_minutes: r.downtime,
            missed_requests: r.lost,
            credits_used: r.cost,
        }
    }

    scenario failure-drill {
        step replay();
        expect {
            measures.downtime <= 48 && measures.lost < 5000 && measures.cost < 100;
        }
    }

    /// With the initial sizing, normal traffic fits; the incident windows account for 38 minutes.
    scenario reference-deployment {
        step replay();
        expect {
            measures.downtime == 38 && measures.lost == 1774 && measures.cost == 9;
        }
    }

    /// The standby can carry traffic after promotion; the cold cache still exposes the writer.
    scenario warm-standby {
        given { params: {standby: 3, lanes: 3, cache: 3} }
        step replay();
        expect {
            measures.downtime == 9 && measures.lost == 364 && measures.cost == 22;
        }
    }

    objective least-downtime {
        scenario: "failure-drill";
        explore: true;
        minimize: measures.loss;
        vary: {
            primary: [2, 3, 4, 5],
            standby: [1, 2, 3, 4],
            lanes: [1, 2, 3, 4],
            cache: [0, 1, 2, 3],
            detection: [1, 2, 3, 4],
            defer_jobs: [false, true],
        };
    }
}

/// Run either a slice or the whole configuration space against the same incident schedule.
#[domain(resilience)]
system Drill {
    params {
        start: Int = 0;
        count: Int = 1;
    }

    state {
        readings: List<Reading> = [];
        minutes: Int = 48;
        budgets: List<Int> = [16, 22, 28];
        incidents: List<String> = [
            "Steady traffic",
            "Probe fault",
            "Traffic surge",
            "Primary zone lost",
            "Link degraded",
            "Replica catch-up",
            "Cache cold",
            "Traffic restored",
        ];
    }

    /// Evaluate consecutive one-setting mutations over the original drill.
    operation run() {
        require params.start >= 0 && params.count > 0
                    && params.start + params.count <= 2048 else outside-space;
        update {
            readings: map(
                range(params.count),
                |n| measure_deployment(candidate(params.start + n)),
            ),
        }
    }

    /// Every measured outage fits inside the 48-minute drill and agrees with the incident ledger.
    scenario capture {
        step run();
        expect {
            len(state.readings) == params.count;
            all(
                state.readings,
                |r| r.downtime >= 0 && r.downtime <= 48 && sum(r.by_incident) == r.downtime
                    && r.lost >= 0,
            );
        }
    }
}
