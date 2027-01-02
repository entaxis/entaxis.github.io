systems 2

/// Sample the three interactive illustrations on the website.
package hero;

/// Ease between two values in thousandths. Both lift and river can reverse mid-course.
fn ramp(start: Int, goal: Int, phase: Int) -> Int {
    example ramp(1000, 5000, 500) == 3000;
    example ramp(3000, 1000, 1200) == 1000;
    example ramp(1000, 0, 500) == 500;
    example ramp(0, 1000, -20) == 0;

    let x = if phase < 0 { 0 } else if phase > 1000 { 1000 } else { phase };
    start + (goal - start) * x * x * (3000 - 2 * x) / 1000000000
}

/// The illustrated lift closes its doors before it moves and reopens only on arrival.
fn doors(position: Int, goal: Int, initial: Int, elapsed: Int, arrival: Int) -> Int {
    example doors(1000, 5000, 1000, 0, 3000) == 1000;
    example doors(1500, 5000, 1000, 700, 3000) == 0;
    example doors(4500, 5000, 0, 4000, 3000) == 0;
    example doors(5000, 5000, 0, 4000, 3000) == 1000;

    if elapsed < 500 {
        ramp(initial, 0, elapsed * 2)
    } else if position == goal && elapsed >= arrival {
        ramp(0, 1000, (elapsed - arrival) * 2)
    } else {
        0
    }
}

/// Apply a Q15 gain of approximately 0.6 to one signed 16-bit sample.
fn scale(sample: Int) -> Int {
    example scale(32767) == 19660;
    example scale(0) == 0;
    example scale(-32768) == -19661;

    sample * 19661 / 32768
}
