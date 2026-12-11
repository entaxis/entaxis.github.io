/// Level 0 of an elevator refined from the building down to the electrons in its control unit
/// (specs/examples/elevator/, format § 6.4): the building's elevator as its users and the safety
/// rules see it. Ten floors, 0 to 9, of 3.5 m, served by a group of two cars; a hall call is
/// pressed at a floor, registered and acknowledged by the button's lamp, and answered by a car that
/// departs only with its doors closed, never runs faster than its governor allows, and stops level
/// at the called floor before its doors open. Its budgets bind every level below: the power the
/// installation may draw, the time from a press to the doors opening for a call five floors from an
/// idle car, and the time within which a press is acknowledged. Its safety properties are
/// model-checked here and on every level that refines it.
package elevator-building;
use vertical-transport;

source lift-code {
    how: "recalled";
    cite: "European lift safety rules for electric lifts (EN 81-20 style): stopping accuracy of \
        the car at a landing +-10 mm, levelling accuracy +-20 mm while loading; the overspeed \
        governor trips at no less than 115 % of rated speed; the doors must be closed and locked \
        before the car moves (memory, not verified).";
}

source lift-planning {
    how: "recalled";
    cite: "Planning dimensions of passenger lifts (ISO 4190-1 style): a 1000 kg car about 1.1 m \
        wide, 2.1 m deep and 2.2 m high inside behind a 0.9 m centre-opening door, in a shaft of \
        about 1.8 x 2.6 m with a pit of about 1.5 m and some 4 m of headroom above the top \
        landing; rated speed 1.6 m/s common for ten floors (memory).";
}

source supply {
    how: "recalled";
    cite: "The feed of a traction lift: 400 V three-phase protected at about 32 A per car, \
        sqrt(3) x 400 V x 32 A = 22.2 kW (memory).";
}

source waiting-time {
    how: "recalled";
    cite: "Barney G, Al-Sharif L. Elevator Traffic Handbook, 2nd ed., Routledge 2016: an average \
        waiting time under 20 s is excellent and under 30 s acceptable in an office building; 25 \
        s taken here as the design limit for one call (memory).";
}

source response-limit {
    how: "recalled";
    cite: "Nielsen J. Usability Engineering, Academic Press 1993, chapter 5: about 0.1 s is the \
        limit for a user to feel that the system reacts instantaneously; accessibility rules for \
        lifts (EN 81-70 style) ask that a registered call be acknowledged by light and sound as \
        it is pressed (memory).";
}

source building {
    how: "tuned";
    cite: "This example's building: ten floors, 0 to 9, of 3.5 m, two cars side by side.";
}

/// An elevator at every level of fidelity: the building's car, the hoistway and machine, the signal
/// path and the drive, their components, the input stage, the electrons.
domain elevator within vertical-transport::elevators;

/// The building's elevator (level 0): a car of the group of two as its controller sees it
/// (vertical-transport's ElevatorCar: calls served by collective control, doors interlocked, the
/// governor), with the hall call contract: a press at a floor registers the call and lights the
/// button's lamp, which goes out when the car arrives there; the car stops within the stopping
/// accuracy of the floor (lift-code). Its budgets for the levels below: the power the installation
/// draws (supply), the time from a press to the doors opening for a call five floors from an idle
/// car (waiting-time), the time to acknowledge a press (response-limit).
#[extends(vertical-transport::ElevatorCar), domain(elevator)]
system Elevator {
    params {
        #[unit(m), source(building)]
        floor_height: Number = 3.5;
        #[source(building)]
        cars: Int = 2;
        #[unit(kg), source(lift-planning)]
        rated_load: Number = 1000;
        /// The most the installation of one car may draw; every level's parts roll up within it.
        #[unit(W), source(supply)]
        power: Number = 22200;
        /// From a press to the doors open, for a call five floors from an idle car; every level's
        /// shares roll up within it.
        #[unit(s), source(waiting-time)]
        answer: Number = 25;
        /// From a press to the lamp lit.
        #[unit(s), source(response-limit)]
        ack: Number = 0.1;
        #[unit(m), source(lift-code)]
        level_tolerance: Number = 0.01;
        /// The contract: the car stops level; each level below computes its own error.
        #[unit(m), source(lift-code)]
        stop_error: Number = 0;
        #[unit(m), source(lift-planning)]
        shaft_w: Number = 1.8;
        #[unit(m), source(lift-planning)]
        shaft_d: Number = 2.6;
        #[unit(m), source(lift-planning)]
        pit: Number = 1.5;
        #[unit(m), source(lift-planning)]
        headroom: Number = 4;
        #[unit(m), source(lift-planning)]
        car_w: Number = 1.1;
        #[unit(m), source(lift-planning)]
        car_d: Number = 2.1;
        #[unit(m), source(lift-planning)]
        car_h: Number = 2.2;
        #[unit(m), source(lift-planning)]
        door_w: Number = 0.9;
    }

    state {
        /// Floors whose hall button lamp is lit.
        lamps: List<Int> = [];
        /// Height of the car's sill above the landing's at the last stop.
        #[unit(m)]
        level_error: Number = 0;
    }

    /// A hall button at a floor: the call is registered and the button's lamp lit (none at the
    /// floor where the car stands idle).
    #[refuse([
        {
            reason: "no-such-floor",
            when: ["input.floor >= 0 && input.floor < params.floors"],
            data: {floors: "params.floors"},
        },
    ])]
    operation press(floor: Int) {
        update {
            calls: if contains(state.calls, floor) || floor == state.floor && !state.moving {
                state.calls
            } else {
                append(state.calls, floor)
            },
            lamps: if contains(state.lamps, floor) || floor == state.floor && !state.moving {
                state.lamps
            } else {
                append(state.lamps, floor)
            },
        }
    }

    /// The car stops at its target: the lamp there goes out, and the car stands as level as its
    /// level of fidelity says.
    #[refines(true)]
    operation arrive() {
        update {
            lamps: filter(state.lamps, |f| f != state.target),
            level_error: params.stop_error,
        }
    }

    /// The car waits at floor 0 with its doors closed; a press at floor 5 registers the call and
    /// lights its lamp; the car departs for 5 (opening the doors on the way is refused), arrives
    /// level within 10 mm, the lamp goes out and the doors open.
    scenario hall-call-at-five {
        given { floor: 0, doors_open: false }
        step press(floor: 5) expect { state.lamps == [5] && state.calls == [5]; };
        step press(floor: 12) reason(no-such-floor);
        step depart() expect { state.target == 5 && state.moving; };
        step open_doors() reason(car-moving);
        step arrive();
        step open_doors();
        expect {
            state.floor == 5 && state.lamps == [] && state.doors_open
                && abs(state.level_error) <= params.level_tolerance;
        }
    }

    /// The speed the car keeps never exceeds the governor's trip speed, 115 % of rated: above it
    /// the safety gear has already stopped the car (lift-code).
    property within-trip-speed {
        formula: "AG {state.speed <= params.rated_speed * params.trip_ratio}";
    }

    /// The doors are open only where the car stands within the stopping accuracy of the floor
    /// (lift-code).
    property doors-open-level {
        formula: "AG ({state.doors_open} -> {abs(state.level_error) <= params.level_tolerance})";
    }

    /// A lit hall lamp is always a registered call not yet served: the lamp never promises what the
    /// car will not do.
    property lamp-is-a-call {
        formula: "AG {all(state.lamps, f => contains(state.calls, f))}";
    }

    explore {
        depth: 6;
        inputs: {call: {floor: [0, 3, 9]}, press: {floor: [5]}, sense_speed: {v: [1.6, 1.7, 1.9]}};
    }
}
