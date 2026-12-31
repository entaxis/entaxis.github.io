systems 2

/// Compare the same eight service incidents across a fixed deployment grid.
package resilience;

/// Workers, redundancy, traffic lanes, cache, health checks and the job policy.
struct Deployment {
    primary: Int,
    standby: Int,
    lanes: Int,
    cache: Int,
    detection: Int,
    defer_jobs: Bool,
}

/// Reflect alternate runs to change a single setting between adjacent rows.
fn coordinate(i: Int, stride: Int, width: Int) -> Int {
    example coordinate(3, 1, 4) == 3;
    example coordinate(4, 1, 4) == 3;
    example coordinate(5, 1, 4) == 2;

    let digit = mod(idiv(i, stride), width);
    if mod(idiv(i, stride * width), 2) == 0 { digit } else { width - 1 - digit }
}

/// Row zero starts with two workers and a single standby. The first change defers jobs.
fn candidate(i: Int) -> Deployment {
    example candidate(0) == Deployment {primary: 2, standby: 1, lanes: 1, cache: 0, detection: 4, defer_jobs: false};
    example candidate(1).defer_jobs;
    example candidate(2047).primary == 5;

    Deployment {
        primary: 2 + coordinate(i, 512, 4),
        standby: 1 + coordinate(i, 128, 4),
        lanes: 1 + coordinate(i, 32, 4),
        cache: coordinate(i, 8, 4),
        detection: 4 - coordinate(i, 2, 4),
        defer_jobs: coordinate(i, 1, 2) == 1
    }
}

/// Fast detection and deferred jobs use the same budget as physical capacity.
fn credits(c: Deployment) -> Int {
    example credits(candidate(0)) == 9;
    example credits(candidate(1)) == 11;

    2 * c.primary + 3 * c.standby + 2 * c.lanes + c.cache + (4 - c.detection)
        + (if c.defer_jobs { 2 } else { 0 })
}

/// Demand, downtime and missed requests in a period of constant capacity.
struct Period {
    minutes: Int,
    down: Int,
    lost: Int,
}

/// The slower of two stages limits throughput.
fn limit(a: Int, b: Int) -> Int {
    example limit(12, 9) == 9;
    example limit(24, 28) == 24;

    if a < b { a } else { b }
}

/// Up to half the requests are cacheable. Exactly 95% successful is still available.
fn period(minutes: Int, demand: Int, app: Int, writer: Int, cache: Int) -> Period {
    example period(3, 100, 95, 100, 0) == Period {minutes: 3, down: 0, lost: 15};
    example period(3, 100, 94, 100, 0) == Period {minutes: 3, down: 3, lost: 18};
    example period(2, 80, 0, 0, 90).lost == 80;

    let cached = limit(idiv(demand, 2), cache);
    let missed = demand - limit(demand, cached + limit(app, writer));
    let down = if 20 * missed > demand { minutes } else { 0 };
    Period {minutes: minutes, down: down, lost: minutes * missed}
}

/// Combine two phases of a single incident before plotting it.
fn together(a: Period, b: Period) -> Period {
    example together(period(1, 12, 0, 0, 0), period(4, 12, 50, 50, 0)) == Period {minutes: 5, down: 1, lost: 12};

    Period {minutes: a.minutes + b.minutes, down: a.down + b.down, lost: a.lost + b.lost}
}

/// The probe fault and the lost zone each have two phases.
/// Healthy traffic, a surge, degraded links, replica recovery and a cold cache make up the rest.
fn incidents(c: Deployment) -> List<Period> {
    example len(incidents(candidate(0))) == 8;

    let active = c.primary * 32;
    let warm = c.standby * 24;
    let hits = c.cache * 8;
    let diversion = if c.detection == 1 { 1 } else { 0 };
    let election = c.detection + (4 - c.lanes);
    let recovery = if c.defer_jobs { 112 } else { 68 };
    [
        period(6, 64, active, 110, hits),
        together(period(2 - diversion, 72, active, 110, hits), period(diversion, 72, warm, 36, hits)),
        period(7, 110, active + idiv(warm, 2), 100, hits),
        together(period(election, 80, 0, 0, hits), period(12 - election, 80, warm, 52 + c.lanes * 9, hits)),
        period(7, 80, warm, 20 + c.lanes * 12, hits),
        period(6, 94, active + idiv(warm, 2), limit(recovery, 44 + c.lanes * 14), hits),
        period(4, 82, active, recovery, 0),
        period(4, 64, active, 110, hits)
    ]
}

/// The reader can compare both total downtime and the contribution of every incident.
struct Reading {
    config: Deployment,
    minutes: Int,
    cost: Int,
    downtime: Int,
    lost: Int,
    by_incident: List<Int>,
}

/// Apply all 48 minutes of the drill to the selected deployment.
fn measureDeployment(c: Deployment) -> Reading {
    example measureDeployment(candidate(0)).minutes == 48;
    example measureDeployment(candidate(0)).downtime == 38;
    example measureDeployment(candidate(0)).lost == 1774;
    example measureDeployment(candidate(2047)).by_incident == [0, 0, 7, 12, 7, 6, 4, 0];

    let drill = incidents(c);
    let minutes = 0;
    let downtime = 0;
    let lost = 0;
    let breakdown: List<Int> = [];
    for i in 0..8 {
        let w = drill[i] ?? Period {minutes: 0, down: 0, lost: 0};
        minutes = minutes + w.minutes;
        downtime = downtime + w.down;
        lost = lost + w.lost;
        breakdown = push(breakdown, w.down);
    }
    Reading {config: c, minutes: minutes, cost: credits(c), downtime: downtime, lost: lost, by_incident: breakdown}
}

/// The three controls on the budget selector are in service credits.
fn budgets() -> List<Int> {
    example budgets() == [16, 22, 28];

    [16, 22, 28]
}

/// One name for each measurement in the 48-minute drill.
fn labels() -> List<String> {
    example len(labels()) == len(incidents(candidate(0)));

    [
        "Steady traffic", "Probe fault", "Traffic surge", "Primary zone lost",
        "Link degraded", "Replica catch-up", "Cache cold", "Traffic restored"
    ]
}
