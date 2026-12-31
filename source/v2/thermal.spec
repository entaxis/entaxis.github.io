systems 2

/// A one-room house on the recorded winter day. Temperatures and power are
/// fixed-point billionths so a minute of heating can be repeated in a browser.
package thermal;

/// Gain in hundreds of watts per kelvin and an index into the power settings.
struct Heater {
    gain: Int,
    limit: Int,
}

/// The first choice is the weak heater. The others cover 500 to 3000 watts.
fn watts(setting: Int) -> Int {
    example watts(0) == 300;
    example watts(7) == 2000;
    example watts(11) == 3000;

    if setting == 0 { 300 } else { 250 + setting * 250 }
}

/// Heat output and net heat after losing 60 watts per kelvin to the outdoors.
struct Flow {
    power: Int,
    net: Int,
}

/// The thermostat aims for 21 degrees with an outside temperature of 2.
fn flow(c: Heater, temp: Int) -> Flow {
    example flow(Heater {gain: 10, limit: 7}, 15000000000).net == 1220000000000;
    example flow(Heater {gain: 10, limit: 7}, 21000000000).power == 0;

    let demand = c.gain * 100 * (21000000000 - temp);
    let capacity = watts(c.limit) * 1000000000;
    let power = if demand <= 0 { 0 } else if demand < capacity { demand } else { capacity };
    Flow {power: power, net: power - 60 * (temp - 2000000000)}
}

/// Temperature, cumulative heat input and accumulated degree-minutes below 20 °C.
struct Room {
    temp: Int,
    energy: Int,
    cold: Int,
}

/// Both heaters start in the same room.
fn initial() -> Room {
    example initial().temp == 15000000000;

    Room {temp: 15000000000, energy: 0, cold: 0}
}

/// The room stores 2 MJ per kelvin. Use four slopes per minute (Runge-Kutta).
fn minute(c: Heater, r: Room) -> Room {
    example minute(Heater {gain: 10, limit: 7}, initial()).energy == 120000000000000;
    example minute(Heater {gain: 10, limit: 0}, initial()).temp < initial().temp;

    let a = flow(c, r.temp);
    let b = flow(c, r.temp + a.net * 30 / 2000000);
    let third = flow(c, r.temp + b.net * 30 / 2000000);
    let fourth = flow(c, r.temp + third.net * 60 / 2000000);
    let t = r.temp + (a.net + 2 * b.net + 2 * third.net + fourth.net) * 10 / 2000000;
    let heating = (a.power + 2 * b.power + 2 * third.power + fourth.power) * 10;
    let deficit = 20000000000 - (r.temp + t) / 2;
    Room {
        temp: t, energy: r.energy + heating,
        cold: r.cold + (if deficit > 0 { deficit } else { 0 })
    }
}

/// A point in thousandths of a degree, milliwatts and watt hours.
struct Sample {
    temperature: Int,
    power: Int,
    energy: Int,
}

/// Round only for display and comparison with a recorded point.
fn sample(c: Heater, r: Room) -> Sample {
    example sample(Heater {gain: 10, limit: 7}, initial()).power == 2000000;

    Sample {
        temperature: (r.temp + 500000) / 1000000,
        power: (flow(c, r.temp).power + 500000) / 1000000,
        energy: (r.energy + 1800000000000) / 3600000000000
    }
}

/// Every day has the opening reading and one sample every forty minutes.
struct Day {
    frames: List<Sample>,
    temperature: Int,
    energy: Int,
    cold: Int,
    rated: Int,
}

/// The same 1,440 minutes are evaluated for every combination of settings.
fn simulate(c: Heater) -> Day {
    example simulate(Heater {gain: 10, limit: 0}).energy == 7200;
    example simulate(Heater {gain: 10, limit: 7}).temperature == 19925;

    let room = initial();
    let frames: List<Sample> = [sample(c, room)];
    for n in 0..36 {
        for i in 0..40 {
            room = minute(c, room);
        }
        frames = push(frames, sample(c, room));
    }
    let final = sample(c, room);
    Day {
        frames: frames, temperature: final.temperature, energy: final.energy,
        cold: (room.cold + 30000000) / 60000000, rated: watts(c.limit)
    }
}

/// The optimization considers a strict upper bound on cold degree-hours.
struct Budget {
    hours: Int,
}

/// Compare the 20 gains at each of the four original power ratings.
fn candidate(i: Int) -> Heater {
    example candidate(0) == Heater {gain: 1, limit: 3};
    example candidate(79) == Heater {gain: 20, limit: 11};

    let limits = [3, 5, 7, 11];
    Heater {gain: i - (i / 20) * 20 + 1, limit: limits[i / 20] ?? 3}
}

/// Qualifying trials and the winner under the selected comfort limit.
struct Best {
    qualified: Int,
    gain_w: Int,
    rated: Int,
    energy: Int,
    cold: Int,
}

/// Compare energy to the nearest watt hour. Keep the lower power on ties.
fn consider(goal: Budget, best: Best, gain: Int, day: Day) -> Best {
    example consider(Budget {hours: 25}, empty(), 10, simulate(Heater {gain: 10, limit: 7})).qualified == 1;
    example consider(Budget {hours: 25}, empty(), 10, simulate(Heater {gain: 10, limit: 0})).qualified == 0;

    let fits = day.cold < goal.hours * 1000;
    let improve = best.qualified == 0 || day.energy < best.energy
        || (day.energy == best.energy && day.rated < best.rated);
    if !fits {
        best
    } else if improve {
        Best {
            qualified: best.qualified + 1, gain_w: gain * 100, rated: day.rated,
            energy: day.energy, cold: day.cold
        }
    } else {
        Best {
            qualified: best.qualified + 1, gain_w: best.gain_w, rated: best.rated,
            energy: best.energy, cold: best.cold
        }
    }
}

/// No candidate qualifies before the search begins.
fn empty() -> Best {
    example empty().qualified == 0;

    Best {qualified: 0, gain_w: 0, rated: 0, energy: 0, cold: 0}
}

/// Run all 80 configurations for the selected comfort limit.
fn optimize(goal: Budget) -> Best {
    example optimize(Budget {hours: 25}) == Best {qualified: 44, gain_w: 600, rated: 2000, energy: 26938, cold: 22592};

    let best = empty();
    for i in 0..80 {
        let c = candidate(i);
        best = consider(goal, best, c.gain, simulate(c));
    }
    best
}
